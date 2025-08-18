"use client";

import React, { useState } from "react";
import Link from "next/link";
import CreateAuctionForm from "~~/components/marketplace/auction/CreateAuctionForm";
import ListNFTForm from "~~/components/marketplace/listing/ListNFTForm";

const ListPage = () => {
  const [tab, setTab] = useState<"list" | "auction">("list");
  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Listar / Subastar NFT</h1>
        <Link href="/marketplace" className="btn btn-sm btn-outline">
          ← Marketplace
        </Link>
      </div>
      <div role="tablist" className="tabs tabs-boxed">
        <button role="tab" onClick={() => setTab("list")} className={`tab ${tab === "list" ? "tab-active" : ""}`}>
          Venta Fija
        </button>
        <button role="tab" onClick={() => setTab("auction")} className={`tab ${tab === "auction" ? "tab-active" : ""}`}>
          Subasta
        </button>
      </div>
      {tab === "list" ? <ListNFTForm /> : <CreateAuctionForm />}
    </div>
  );
};

export default ListPage;
