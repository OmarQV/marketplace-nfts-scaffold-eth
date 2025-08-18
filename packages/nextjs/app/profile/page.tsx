"use client";
import React from "react";
import { MyNFTs } from "~~/components/marketplace/MyNFTs";

export default function ProfilePage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Mi Perfil</h1>
      <MyNFTs />
    </div>
  );
}
