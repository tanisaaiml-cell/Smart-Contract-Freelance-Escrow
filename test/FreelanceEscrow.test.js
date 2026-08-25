const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

describe("FreelanceEscrow", function () {
  async function deployFixture() {
    const [arbitrator, client, freelancer, outsider] = await ethers.getSigners();
    const Escrow = await ethers.getContractFactory("FreelanceEscrow");
    const escrow = await Escrow.deploy(arbitrator.address);
    await escrow.waitForDeployment();

    const amount = ethers.parseEther("1");
    return { escrow, arbitrator, client, freelancer, outsider, amount };
  }

  async function createEscrow(escrow, client, freelancer, amount) {
    await escrow.connect(client).createEscrow(
      freelancer.address,
      "Landing page redesign",
      amount
    );
    return 1n;
  }

  async function createAndFund(ctx) {
    const id = await createEscrow(ctx.escrow, ctx.client, ctx.freelancer, ctx.amount);
    await ctx.escrow.connect(ctx.client).fundEscrow(id, { value: ctx.amount });
    return id;
  }

  it("client creates an escrow", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createEscrow(ctx.escrow, ctx.client, ctx.freelancer, ctx.amount);
    const e = await ctx.escrow.getEscrowDetails(id);
    expect(e.client).to.equal(ctx.client.address);
    expect(e.freelancer).to.equal(ctx.freelancer.address);
    expect(e.amount).to.equal(ctx.amount);
    expect(e.state).to.equal(0n); // CREATED
  });

  it("rejects an invalid freelancer address", async function () {
    const ctx = await loadFixture(deployFixture);
    await expect(
      ctx.escrow.connect(ctx.client).createEscrow(
        ethers.ZeroAddress,
        "Invalid project",
        ctx.amount
      )
    ).to.be.revertedWith("Invalid freelancer");
  });

  it("accepts the correct funding amount", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createAndFund(ctx);
    const e = await ctx.escrow.getEscrowDetails(id);
    expect(e.deposited).to.equal(ctx.amount);
    expect(e.state).to.equal(1n); // FUNDED
  });

  it("rejects insufficient funding", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createEscrow(ctx.escrow, ctx.client, ctx.freelancer, ctx.amount);
    await expect(
      ctx.escrow.connect(ctx.client).fundEscrow(id, { value: ethers.parseEther("0.5") })
    ).to.be.revertedWith("Send exact escrow amount");
  });

  it("allows the freelancer to start work", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createAndFund(ctx);
    await ctx.escrow.connect(ctx.freelancer).startWork(id);
    expect((await ctx.escrow.getEscrowDetails(id)).state).to.equal(2n); // IN_PROGRESS
  });

  it("blocks an unauthorized user from starting work", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createAndFund(ctx);
    await expect(ctx.escrow.connect(ctx.outsider).startWork(id)).to.be.revertedWith(
      "Only freelancer"
    );
  });

  it("allows the freelancer to submit work", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createAndFund(ctx);
    await ctx.escrow.connect(ctx.freelancer).startWork(id);
    await ctx.escrow.connect(ctx.freelancer).submitWork(id, "ipfs://demo-proof");
    const e = await ctx.escrow.getEscrowDetails(id);
    expect(e.state).to.equal(3n); // SUBMITTED
    expect(e.workSubmission).to.equal("ipfs://demo-proof");
  });

  it("client approval releases payment to the freelancer", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createAndFund(ctx);
    await ctx.escrow.connect(ctx.freelancer).startWork(id);
    await ctx.escrow.connect(ctx.freelancer).submitWork(id, "work-proof");

    await expect(ctx.escrow.connect(ctx.client).approveAndReleasePayment(id))
      .to.changeEtherBalances([ctx.escrow, ctx.freelancer], [-ctx.amount, ctx.amount]);

    expect((await ctx.escrow.getEscrowDetails(id)).state).to.equal(4n); // COMPLETED
  });

  it("cannot release the same payment twice", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createAndFund(ctx);
    await ctx.escrow.connect(ctx.freelancer).startWork(id);
    await ctx.escrow.connect(ctx.freelancer).submitWork(id, "work-proof");
    await ctx.escrow.connect(ctx.client).approveAndReleasePayment(id);

    await expect(
      ctx.escrow.connect(ctx.client).approveAndReleasePayment(id)
    ).to.be.revertedWith("Work is not submitted");
  });

  it("refunds the client when a funded project is cancelled before work starts", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createAndFund(ctx);

    await expect(ctx.escrow.connect(ctx.client).cancelAndRefund(id))
      .to.changeEtherBalances([ctx.escrow, ctx.client], [-ctx.amount, ctx.amount]);

    expect((await ctx.escrow.getEscrowDetails(id)).state).to.equal(7n); // REFUNDED
  });

  it("blocks an unauthorized refund attempt", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createAndFund(ctx);
    await expect(ctx.escrow.connect(ctx.outsider).cancelAndRefund(id)).to.be.revertedWith(
      "Only client"
    );
  });

  it("lets either project party raise a dispute", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createAndFund(ctx);
    await ctx.escrow.connect(ctx.freelancer).raiseDispute(id);
    expect((await ctx.escrow.getEscrowDetails(id)).state).to.equal(6n); // DISPUTED
  });

  it("allows only the arbitrator to resolve a dispute and split funds", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createAndFund(ctx);
    await ctx.escrow.connect(ctx.client).raiseDispute(id);

    await expect(ctx.escrow.connect(ctx.client).resolveDispute(id, 60)).to.be.revertedWith(
      "Only arbitrator"
    );

    const freelancerShare = ethers.parseEther("0.6");
    const clientShare = ethers.parseEther("0.4");
    await expect(ctx.escrow.connect(ctx.arbitrator).resolveDispute(id, 60))
      .to.changeEtherBalances(
        [ctx.escrow, ctx.freelancer, ctx.client],
        [-ctx.amount, freelancerShare, clientShare]
      );
  });

  it("contract balance is zero after final settlement", async function () {
    const ctx = await loadFixture(deployFixture);
    const id = await createAndFund(ctx);
    await ctx.escrow.connect(ctx.freelancer).startWork(id);
    await ctx.escrow.connect(ctx.freelancer).submitWork(id, "final-build.zip");
    await ctx.escrow.connect(ctx.client).approveAndReleasePayment(id);
    expect(await ctx.escrow.getContractBalance()).to.equal(0n);
  });
});
