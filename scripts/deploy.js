const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  // For this student project, the deployer acts as the dispute arbitrator.
  const Escrow = await hre.ethers.getContractFactory("FreelanceEscrow");
  const escrow = await Escrow.deploy(deployer.address);
  await escrow.waitForDeployment();

  const address = await escrow.getAddress();
  console.log("FreelanceEscrow deployed to:", address);
  console.log("Arbitrator:", deployer.address);

  const artifact = await hre.artifacts.readArtifact("FreelanceEscrow");
  const output = {
    address,
    network: hre.network.name,
    chainId: Number((await hre.ethers.provider.getNetwork()).chainId),
    abi: artifact.abi,
  };

  const destination = path.join(__dirname, "..", "frontend", "src", "deployment.json");
  fs.writeFileSync(destination, JSON.stringify(output, null, 2));
  console.log("Frontend deployment config updated:", destination);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
