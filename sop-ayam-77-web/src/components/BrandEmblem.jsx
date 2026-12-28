import React from 'react';

export default function BrandEmblem({ size = 38 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Emblem Sop Ayam 77"
    >
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#181816" />
      {/* Jengger minimalis */}
      <path
        d="M23 18C23 14.5 26 13 28 15.5C29.5 12.5 34.5 12.5 36 15.5C38 13 41 14.5 41 18"
        stroke="#F6F3EC"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Mangkuk sekaligus siluet badan ayam */}
      <path
        d="M15 28H49C49 38.5 41.4 46 32 46C22.6 46 15 38.5 15 28Z"
        stroke="#F6F3EC"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      {/* Paruh & ekor tegas */}
      <path
        d="M49 28L54 25.5L50.5 31"
        stroke="#D97706"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 28L10 23"
        stroke="#F6F3EC"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Kaki mangkuk */}
      <path
        d="M25 50H39"
        stroke="#D97706"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
