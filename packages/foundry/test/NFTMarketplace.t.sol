// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Test, console} from "forge-std/Test.sol";
import {MyToken} from "../contracts/MyToken.sol";
import {NFTMarketplace} from "../contracts/NFTMarketplace.sol";

contract NFTMarketplaceTest is Test {
    MyToken public myToken;
    NFTMarketplace public marketplace;

    address public owner = makeAddr("owner");
    address public seller = makeAddr("seller");
    address public buyer = makeAddr("buyer");
    address public bidder1 = makeAddr("bidder1");
    address public bidder2 = makeAddr("bidder2");

    uint256 public constant INITIAL_BALANCE = 100 ether;
    string public constant TEST_URI = "https://test.uri/1";

    event ItemListed(
        bytes32 indexed listingId,
        address indexed seller,
        address indexed nftContract,
        uint256 tokenId,
        uint256 price
    );

    event ItemSold(
        bytes32 indexed listingId,
        address indexed buyer,
        address indexed seller,
        uint256 price
    );

    function setUp() public {
        // Setup accounts with ETH
        vm.deal(owner, INITIAL_BALANCE);
        vm.deal(seller, INITIAL_BALANCE);
        vm.deal(buyer, INITIAL_BALANCE);
        vm.deal(bidder1, INITIAL_BALANCE);
        vm.deal(bidder2, INITIAL_BALANCE);

        // Deploy contracts
        vm.startPrank(owner);
        myToken = new MyToken(owner);
        marketplace = new NFTMarketplace(owner);
        vm.stopPrank();
    }

    function testDeployment() public view {
        assertEq(myToken.owner(), owner);
        assertEq(marketplace.owner(), owner);
        assertEq(marketplace.marketFee(), 250); // 2.5%
    }

    // ============================================================================
    // NFT MINTING TESTS
    // ============================================================================

    function testMintNFT() public {
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        assertEq(tokenId, 0);
        assertEq(myToken.ownerOf(tokenId), seller);
        assertEq(myToken.tokenURI(tokenId), TEST_URI);
        assertEq(myToken.totalSupply(), 1);
    }

    function testMintToSelf() public {
        vm.prank(seller);
        uint256 tokenId = myToken.mintToSelf(TEST_URI);
        
        assertEq(tokenId, 0);
        assertEq(myToken.ownerOf(tokenId), seller);
        assertEq(myToken.tokenURI(tokenId), TEST_URI);
    }

    function testOnlyOwnerCanMint() public {
        vm.prank(seller);
        vm.expectRevert();
        myToken.safeMint(buyer, TEST_URI);
    }

    // ============================================================================
    // LISTING TESTS
    // ============================================================================

    function testListItem() public {
        // Mint NFT to seller
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);

        // Approve marketplace
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);

        // List item
        vm.prank(seller);
        vm.expectEmit(false, true, true, true);
        emit ItemListed(
            bytes32(0), // We'll check this separately
            seller,
            address(myToken),
            tokenId,
            1 ether
        );
        
        bytes32 listingId = marketplace.listItem(address(myToken), tokenId, 1 ether);
        
        // Verify listing
        (uint256 listedTokenId, address nftContract, address listingSeller, uint256 price, bool active) = 
            marketplace.listings(listingId);
        
        assertEq(listedTokenId, tokenId);
        assertEq(nftContract, address(myToken));
        assertEq(listingSeller, seller);
        assertEq(price, 1 ether);
        assertTrue(active);

        // Check active listings
        bytes32[] memory activeListings = marketplace.getActiveListings();
        assertEq(activeListings.length, 1);
        assertEq(activeListings[0], listingId);
    }

    function testCannotListWithoutOwnership() public {
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);

        vm.prank(buyer); // Not the owner
        vm.expectRevert("Not the owner");
        marketplace.listItem(address(myToken), tokenId, 1 ether);
    }

    function testCannotListWithoutApproval() public {
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);

        vm.prank(seller);
        vm.expectRevert("Contract not approved");
        marketplace.listItem(address(myToken), tokenId, 1 ether);
    }

    function testCannotListWithZeroPrice() public {
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);

        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);

        vm.prank(seller);
        vm.expectRevert("Price must be greater than zero");
        marketplace.listItem(address(myToken), tokenId, 0);
    }

    // ============================================================================
    // BUYING TESTS
    // ============================================================================

    function testBuyItem() public {
        // Setup listing
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);
        
        vm.prank(seller);
        bytes32 listingId = marketplace.listItem(address(myToken), tokenId, 1 ether);

        // Buy item
        vm.prank(buyer);
        vm.expectEmit(true, true, true, true);
        emit ItemSold(listingId, buyer, seller, 1 ether);
        
        marketplace.buyItem{value: 1 ether}(listingId);

        // Check NFT transfer
        assertEq(myToken.ownerOf(tokenId), buyer);

        // Check listing deactivation
        (, , , , bool active) = marketplace.listings(listingId);
        assertFalse(active);

        // Check pending withdrawals
        uint256 fee = (1 ether * 250) / 10000; // 2.5%
        uint256 sellerAmount = 1 ether - fee;
        
        assertEq(marketplace.pendingWithdrawals(seller), sellerAmount);
        assertEq(marketplace.pendingWithdrawals(owner), fee);

        // Check active listings updated
        bytes32[] memory activeListings = marketplace.getActiveListings();
        assertEq(activeListings.length, 0);
    }

    function testBuyItemWithExcessPayment() public {
        // Setup listing
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);
        
        vm.prank(seller);
        bytes32 listingId = marketplace.listItem(address(myToken), tokenId, 1 ether);

        // Buy with excess payment
        vm.prank(buyer);
        marketplace.buyItem{value: 1.5 ether}(listingId);

        // Check refund
        assertEq(marketplace.pendingWithdrawals(buyer), 0.5 ether);
    }

    function testCannotBuyInactiveListing() public {
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);
        
        vm.prank(seller);
        bytes32 listingId = marketplace.listItem(address(myToken), tokenId, 1 ether);

        // Cancel listing
        vm.prank(seller);
        marketplace.cancelListing(listingId);

        // Try to buy
        vm.prank(buyer);
        vm.expectRevert("Listing not active");
        marketplace.buyItem{value: 1 ether}(listingId);
    }

    function testCannotBuyWithInsufficientPayment() public {
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);
        
        vm.prank(seller);
        bytes32 listingId = marketplace.listItem(address(myToken), tokenId, 1 ether);

        vm.prank(buyer);
        vm.expectRevert("Insufficient payment");
        marketplace.buyItem{value: 0.5 ether}(listingId);
    }

    // ============================================================================
    // AUCTION TESTS
    // ============================================================================

    function testCreateAuction() public {
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);

        vm.prank(seller);
        bytes32 auctionId = marketplace.createAuction(
            address(myToken),
            tokenId,
            0.5 ether,
            1 days
        );

        // Check auction data
        (
            uint256 auctionTokenId,
            address nftContract,
            address auctionSeller,
            uint256 startingPrice,
            uint256 highestBid,
            address highestBidder,
            uint256 endTime,
            bool active,
            bool ended
        ) = marketplace.auctions(auctionId);

        assertEq(auctionTokenId, tokenId);
        assertEq(nftContract, address(myToken));
        assertEq(auctionSeller, seller);
        assertEq(startingPrice, 0.5 ether);
        assertEq(highestBid, 0);
        assertEq(highestBidder, address(0));
        assertEq(endTime, block.timestamp + 1 days);
        assertTrue(active);
        assertFalse(ended);
    }

    function testPlaceBid() public {
        // Create auction
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);

        vm.prank(seller);
        bytes32 auctionId = marketplace.createAuction(
            address(myToken),
            tokenId,
            0.5 ether,
            1 days
        );

        // Place bid
        vm.prank(bidder1);
        marketplace.placeBid{value: 1 ether}(auctionId);

        // Check bid
        (, , , , uint256 highestBid, address highestBidder, , , ) = 
            marketplace.auctions(auctionId);
        
        assertEq(highestBid, 1 ether);
        assertEq(highestBidder, bidder1);
    }

    function testPlaceMultipleBids() public {
        // Create auction
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);

        vm.prank(seller);
        bytes32 auctionId = marketplace.createAuction(
            address(myToken),
            tokenId,
            0.5 ether,
            1 days
        );

        // First bid
        vm.prank(bidder1);
        marketplace.placeBid{value: 1 ether}(auctionId);

        // Second higher bid
        vm.prank(bidder2);
        marketplace.placeBid{value: 1.5 ether}(auctionId);

        // Check highest bid
        (, , , , uint256 highestBid, address highestBidder, , , ) = 
            marketplace.auctions(auctionId);
        
        assertEq(highestBid, 1.5 ether);
        assertEq(highestBidder, bidder2);

        // Check refund for previous bidder
        assertEq(marketplace.pendingWithdrawals(bidder1), 1 ether);
    }

    function testEndAuction() public {
        // Create auction
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);

        vm.prank(seller);
        bytes32 auctionId = marketplace.createAuction(
            address(myToken),
            tokenId,
            0.5 ether,
            1 hours
        );

        // Place bid
        vm.prank(bidder1);
        marketplace.placeBid{value: 1 ether}(auctionId);

        // Fast forward time
        vm.warp(block.timestamp + 1 hours + 1);

        // End auction
        marketplace.endAuction(auctionId);

        // Check NFT transfer
        assertEq(myToken.ownerOf(tokenId), bidder1);

        // Check payments
        uint256 fee = (1 ether * 250) / 10000;
        uint256 sellerAmount = 1 ether - fee;
        
        assertEq(marketplace.pendingWithdrawals(seller), sellerAmount);
        assertEq(marketplace.pendingWithdrawals(owner), fee);

        // Check auction status
        (, , , , , , , bool active, bool ended) = marketplace.auctions(auctionId);
        assertFalse(active);
        assertTrue(ended);
    }

    function testCannotBidOnExpiredAuction() public {
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);

        vm.prank(seller);
        bytes32 auctionId = marketplace.createAuction(
            address(myToken),
            tokenId,
            0.5 ether,
            1 hours
        );

        // Fast forward past end time
        vm.warp(block.timestamp + 2 hours);

        vm.prank(bidder1);
        vm.expectRevert("Auction ended");
        marketplace.placeBid{value: 1 ether}(auctionId);
    }

    // ============================================================================
    // OFFER TESTS
    // ============================================================================

    function testMakeOffer() public {
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);

        vm.prank(buyer);
        marketplace.makeOffer{value: 1 ether}(
            address(myToken),
            tokenId,
            block.timestamp + 1 days
        );

        // Check offer
        NFTMarketplace.Offer[] memory offers = marketplace.getOffers(address(myToken), tokenId);
        assertEq(offers.length, 1);
        assertEq(offers[0].buyer, buyer);
        assertEq(offers[0].amount, 1 ether);
        assertTrue(offers[0].active);
    }

    function testAcceptOffer() public {
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);

        vm.prank(buyer);
        marketplace.makeOffer{value: 1 ether}(
            address(myToken),
            tokenId,
            block.timestamp + 1 days
        );

        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);

        vm.prank(seller);
        marketplace.acceptOffer(address(myToken), tokenId, 0);

        // Check NFT transfer
        assertEq(myToken.ownerOf(tokenId), buyer);

        // Check payments
        uint256 fee = (1 ether * 250) / 10000;
        uint256 sellerAmount = 1 ether - fee;
        
        assertEq(marketplace.pendingWithdrawals(seller), sellerAmount);
        assertEq(marketplace.pendingWithdrawals(owner), fee);
    }

    function testWithdrawOffer() public {
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);

        vm.prank(buyer);
        marketplace.makeOffer{value: 1 ether}(
            address(myToken),
            tokenId,
            block.timestamp + 1 days
        );

        vm.prank(buyer);
        marketplace.withdrawOffer(address(myToken), tokenId, 0);

        // Check refund
        assertEq(marketplace.pendingWithdrawals(buyer), 1 ether);

        // Check offer deactivated
        NFTMarketplace.Offer[] memory offers = marketplace.getOffers(address(myToken), tokenId);
        assertFalse(offers[0].active);
    }

    // ============================================================================
    // WITHDRAWAL TESTS
    // ============================================================================

    function testWithdraw() public {
        // Setup a sale to create pending withdrawal
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);
        
        vm.prank(seller);
        bytes32 listingId = marketplace.listItem(address(myToken), tokenId, 1 ether);

        vm.prank(buyer);
        marketplace.buyItem{value: 1 ether}(listingId);

        // Check pending withdrawal
        uint256 fee = (1 ether * 250) / 10000;
        uint256 sellerAmount = 1 ether - fee;
        assertEq(marketplace.pendingWithdrawals(seller), sellerAmount);

        // Withdraw
        uint256 sellerBalanceBefore = seller.balance;
        vm.prank(seller);
        marketplace.withdraw();

        // Check balance
        assertEq(seller.balance, sellerBalanceBefore + sellerAmount);
        assertEq(marketplace.pendingWithdrawals(seller), 0);
    }

    function testCannotWithdrawZero() public {
        vm.prank(seller);
        vm.expectRevert("No funds to withdraw");
        marketplace.withdraw();
    }

    // ============================================================================
    // ADMIN TESTS
    // ============================================================================

    function testSetMarketFee() public {
        vm.prank(owner);
        marketplace.setMarketFee(500); // 5%
        
        assertEq(marketplace.marketFee(), 500);
    }

    function testCannotSetExcessiveFee() public {
        vm.prank(owner);
        vm.expectRevert("Fee too high");
        marketplace.setMarketFee(1500); // 15% > 10% max
    }

    function testOnlyOwnerCanSetFee() public {
        vm.prank(seller);
        vm.expectRevert();
        marketplace.setMarketFee(500);
    }

    // ============================================================================
    // INTEGRATION TESTS
    // ============================================================================

    function testFullMarketplaceFlow() public {
        // 1. Mint NFT
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);

        // 2. List for sale
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);
        
        vm.prank(seller);
        bytes32 listingId = marketplace.listItem(address(myToken), tokenId, 2 ether);

        // 3. Make offer
        vm.prank(buyer);
        marketplace.makeOffer{value: 1.5 ether}(
            address(myToken),
            tokenId,
            block.timestamp + 1 days
        );

        // 4. Cancel listing and accept offer
        vm.prank(seller);
        marketplace.cancelListing(listingId);

        vm.prank(seller);
        marketplace.acceptOffer(address(myToken), tokenId, 0);

        // 5. Verify final state
        assertEq(myToken.ownerOf(tokenId), buyer);
        
        uint256 fee = (1.5 ether * 250) / 10000;
        uint256 sellerAmount = 1.5 ether - fee;
        assertEq(marketplace.pendingWithdrawals(seller), sellerAmount);
        assertEq(marketplace.pendingWithdrawals(owner), fee);

        // 6. Withdraw funds
        vm.prank(seller);
        marketplace.withdraw();

        vm.prank(owner);
        marketplace.withdraw();
    }

    // ============================================================================
    // FUZZING TESTS
    // ============================================================================

    function testFuzzListingPrice(uint256 price) public {
        vm.assume(price > 0 && price <= 1000 ether);
        
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);
        
        vm.prank(seller);
        bytes32 listingId = marketplace.listItem(address(myToken), tokenId, price);

        (, , , uint256 listingPrice, ) = marketplace.listings(listingId);
        assertEq(listingPrice, price);
    }

    function testFuzzBidAmount(uint256 bidAmount) public {
        vm.assume(bidAmount >= 0.5 ether && bidAmount <= 100 ether);
        vm.deal(bidder1, bidAmount);
        
        vm.prank(owner);
        uint256 tokenId = myToken.safeMint(seller, TEST_URI);
        
        vm.prank(seller);
        myToken.setApprovalForAll(address(marketplace), true);

        vm.prank(seller);
        bytes32 auctionId = marketplace.createAuction(
            address(myToken),
            tokenId,
            0.5 ether,
            1 days
        );

        vm.prank(bidder1);
        marketplace.placeBid{value: bidAmount}(auctionId);

        (, , , , uint256 highestBid, , , , ) = marketplace.auctions(auctionId);
        assertEq(highestBid, bidAmount);
    }
}