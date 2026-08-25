// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title FreelanceEscrow
 * @notice Educational ETH escrow for freelance projects.
 * @dev A client creates and funds an escrow, a freelancer submits work,
 *      and the client releases payment. Either party can raise a dispute,
 *      which the immutable arbitrator can resolve by splitting escrowed ETH.
 */
contract FreelanceEscrow is ReentrancyGuard {
    enum State {
        CREATED,
        FUNDED,
        IN_PROGRESS,
        SUBMITTED,
        COMPLETED,
        CANCELLED,
        DISPUTED,
        REFUNDED
    }

    struct Escrow {
        uint256 id;
        string title;
        address payable client;
        address payable freelancer;
        uint256 amount;
        uint256 deposited;
        State state;
        uint256 createdAt;
        string workSubmission;
    }

    address public immutable arbitrator;
    uint256 public escrowCount;
    mapping(uint256 => Escrow) private escrows;

    event EscrowCreated(
        uint256 indexed projectId,
        address indexed client,
        address indexed freelancer,
        uint256 amount,
        string title
    );
    event FundsDeposited(uint256 indexed projectId, address indexed client, uint256 amount);
    event WorkStarted(uint256 indexed projectId, address indexed freelancer);
    event WorkSubmitted(uint256 indexed projectId, address indexed freelancer, string submission);
    event PaymentReleased(uint256 indexed projectId, address indexed freelancer, uint256 amount);
    event RefundIssued(uint256 indexed projectId, address indexed client, uint256 amount);
    event EscrowCancelled(uint256 indexed projectId, address indexed client);
    event DisputeRaised(uint256 indexed projectId, address indexed raisedBy);
    event DisputeResolved(
        uint256 indexed projectId,
        uint256 freelancerAmount,
        uint256 clientAmount
    );

    modifier escrowExists(uint256 projectId) {
        require(projectId > 0 && projectId <= escrowCount, "Escrow does not exist");
        _;
    }

    modifier onlyClient(uint256 projectId) {
        require(msg.sender == escrows[projectId].client, "Only client");
        _;
    }

    modifier onlyFreelancer(uint256 projectId) {
        require(msg.sender == escrows[projectId].freelancer, "Only freelancer");
        _;
    }

    modifier onlyArbitrator() {
        require(msg.sender == arbitrator, "Only arbitrator");
        _;
    }

    constructor(address _arbitrator) {
        require(_arbitrator != address(0), "Invalid arbitrator");
        arbitrator = _arbitrator;
    }

    /** Create an unfunded escrow. */
    function createEscrow(
        address payable freelancer,
        string calldata title,
        uint256 amount
    ) external returns (uint256 projectId) {
        require(freelancer != address(0), "Invalid freelancer");
        require(freelancer != msg.sender, "Client and freelancer must differ");
        require(bytes(title).length > 0, "Title required");
        require(amount > 0, "Amount must be greater than zero");

        projectId = ++escrowCount;
        escrows[projectId] = Escrow({
            id: projectId,
            title: title,
            client: payable(msg.sender),
            freelancer: freelancer,
            amount: amount,
            deposited: 0,
            state: State.CREATED,
            createdAt: block.timestamp,
            workSubmission: ""
        });

        emit EscrowCreated(projectId, msg.sender, freelancer, amount, title);
    }

    /** Fund an escrow with exactly the agreed ETH amount. */
    function fundEscrow(uint256 projectId)
        external
        payable
        escrowExists(projectId)
        onlyClient(projectId)
    {
        Escrow storage e = escrows[projectId];
        require(e.state == State.CREATED, "Escrow is not fundable");
        require(msg.value == e.amount, "Send exact escrow amount");

        e.deposited = msg.value;
        e.state = State.FUNDED;

        emit FundsDeposited(projectId, msg.sender, msg.value);
    }

    /** Freelancer accepts the funded project and starts work. */
    function startWork(uint256 projectId)
        external
        escrowExists(projectId)
        onlyFreelancer(projectId)
    {
        Escrow storage e = escrows[projectId];
        require(e.state == State.FUNDED, "Escrow is not ready to start");

        e.state = State.IN_PROGRESS;
        emit WorkStarted(projectId, msg.sender);
    }

    /** Freelancer submits a work proof/reference string. */
    function submitWork(uint256 projectId, string calldata submission)
        external
        escrowExists(projectId)
        onlyFreelancer(projectId)
    {
        Escrow storage e = escrows[projectId];
        require(e.state == State.IN_PROGRESS, "Work is not in progress");
        require(bytes(submission).length > 0, "Submission required");

        e.workSubmission = submission;
        e.state = State.SUBMITTED;
        emit WorkSubmitted(projectId, msg.sender, submission);
    }

    /** Client approves submitted work and releases the full escrowed amount. */
    function approveAndReleasePayment(uint256 projectId)
        external
        nonReentrant
        escrowExists(projectId)
        onlyClient(projectId)
    {
        Escrow storage e = escrows[projectId];
        require(e.state == State.SUBMITTED, "Work is not submitted");
        require(e.deposited > 0, "No escrow balance");

        // Checks-effects-interactions: finalize state before the external call.
        uint256 payment = e.deposited;
        e.deposited = 0;
        e.state = State.COMPLETED;

        (bool sent, ) = e.freelancer.call{value: payment}("");
        require(sent, "Payment transfer failed");

        emit PaymentReleased(projectId, e.freelancer, payment);
    }

    /**
     * @notice Client cancels before work starts.
     * @dev CREATED cancels without funds. FUNDED returns all escrowed ETH.
     */
    function cancelAndRefund(uint256 projectId)
        external
        nonReentrant
        escrowExists(projectId)
        onlyClient(projectId)
    {
        Escrow storage e = escrows[projectId];
        require(
            e.state == State.CREATED || e.state == State.FUNDED,
            "Cannot cancel at this stage"
        );

        if (e.state == State.CREATED) {
            e.state = State.CANCELLED;
            emit EscrowCancelled(projectId, msg.sender);
            return;
        }

        uint256 refund = e.deposited;
        e.deposited = 0;
        e.state = State.REFUNDED;

        (bool sent, ) = e.client.call{value: refund}("");
        require(sent, "Refund transfer failed");

        emit RefundIssued(projectId, e.client, refund);
    }

    /** Client or freelancer can freeze an unsettled funded project for arbitration. */
    function raiseDispute(uint256 projectId) external escrowExists(projectId) {
        Escrow storage e = escrows[projectId];
        require(
            msg.sender == e.client || msg.sender == e.freelancer,
            "Only project parties"
        );
        require(
            e.state == State.FUNDED ||
                e.state == State.IN_PROGRESS ||
                e.state == State.SUBMITTED,
            "Escrow cannot be disputed"
        );

        e.state = State.DISPUTED;
        emit DisputeRaised(projectId, msg.sender);
    }

    /**
     * @notice Resolve a dispute by assigning 0-100% to the freelancer.
     * @param freelancerSharePercent Integer percentage from 0 to 100.
     */
    function resolveDispute(uint256 projectId, uint8 freelancerSharePercent)
        external
        nonReentrant
        escrowExists(projectId)
        onlyArbitrator
    {
        Escrow storage e = escrows[projectId];
        require(e.state == State.DISPUTED, "Escrow is not disputed");
        require(freelancerSharePercent <= 100, "Invalid split");
        require(e.deposited > 0, "No escrow balance");

        uint256 total = e.deposited;
        uint256 freelancerAmount = (total * freelancerSharePercent) / 100;
        uint256 clientAmount = total - freelancerAmount;

        e.deposited = 0;
        e.state = freelancerSharePercent == 0 ? State.REFUNDED : State.COMPLETED;

        if (freelancerAmount > 0) {
            (bool freelancerPaid, ) = e.freelancer.call{value: freelancerAmount}("");
            require(freelancerPaid, "Freelancer transfer failed");
        }

        if (clientAmount > 0) {
            (bool clientPaid, ) = e.client.call{value: clientAmount}("");
            require(clientPaid, "Client transfer failed");
        }

        emit DisputeResolved(projectId, freelancerAmount, clientAmount);
    }

    function getEscrowDetails(uint256 projectId)
        external
        view
        escrowExists(projectId)
        returns (Escrow memory)
    {
        return escrows[projectId];
    }

    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }

    receive() external payable {
        revert("Use fundEscrow");
    }
}
