// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Script, console} from "forge-std/Script.sol";
import {MyToken} from "../contracts/MyToken.sol";
import {NFTMarketplace} from "../contracts/NFTMarketplace.sol";

contract DeployScript is Script {
    MyToken public myToken;
    NFTMarketplace public marketplace;

    function run() external {
        // PRIVATE_KEY puede venir como hex (64) sin 0x; aceptamos ambos.
        bytes32 pkBytes = vm.envBytes32("PRIVATE_KEY");
        uint256 deployerPrivateKey = uint256(pkBytes);
        address deployer = vm.addr(deployerPrivateKey);

        console.log("Deploying with:", deployer);
        console.log("Balance:", deployer.balance);

        vm.startBroadcast(deployerPrivateKey);

        // Deploy siempre nuevo (MVP). Para upgrade futuro se podrían leer addresses previas de un json.
        myToken = new MyToken(deployer);
        marketplace = new NFTMarketplace(deployer);

        vm.stopBroadcast();

        console.log("MyToken:", address(myToken));
        console.log("NFTMarketplace:", address(marketplace));
        console.log("Owner(MyToken):", myToken.owner());
        console.log("Owner(Marketplace):", marketplace.owner());
        console.log("Fee:", marketplace.marketFee());

        console.log("\n=== SUMMARY ===");
        console.log("Chain:", block.chainid);
        console.log("Deployer:", deployer);
        console.log("MyToken:", address(myToken));
        console.log("Marketplace:", address(marketplace));
        console.log("============\n");
    }
}