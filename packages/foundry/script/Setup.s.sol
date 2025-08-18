// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Script, console} from "forge-std/Script.sol";
import {MyToken} from "../contracts/MyToken.sol";
import {NFTMarketplace} from "../contracts/NFTMarketplace.sol";

contract SetupScript is Script {
    MyToken public myToken;
    NFTMarketplace public marketplace;

    function run() external {
        // Load deployed addresses (you can hardcode these after deployment)
        myToken = MyToken(vm.envAddress("MY_TOKEN_ADDRESS"));
        marketplace = NFTMarketplace(payable(vm.envAddress("MARKETPLACE_ADDRESS")));

        vm.startBroadcast();

        // Mint some test NFTs
        string memory baseURI = "https://ipfs.io/ipfs/QmTest";
        
        for (uint i = 1; i <= 5; i++) {
            string memory tokenURI = string(abi.encodePacked(baseURI, vm.toString(i)));
            myToken.mintToSelf(tokenURI);
            console.log("Minted NFT #", i-1, "to", msg.sender);
        }

        // Approve marketplace for all tokens
        myToken.setApprovalForAll(address(marketplace), true);
        console.log("Approved marketplace for all tokens");

        vm.stopBroadcast();
    }
}
