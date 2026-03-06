import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import { ChevronLeft, Mic, MicOff } from 'lucide-react';
import { getBookBySlug } from '@/lib/actions/book.actions';
import VapiControls from "@/components/VapiControls";

interface PageProps {
  params: Promise<{ slug: string }>;
}

const BookDetailsPage = async ({ params }: PageProps) => {
  const { userId } = await auth();
  if (!userId) {
    redirect('/sign-in');
  }

  const { slug } = await params;
  const result = await getBookBySlug(slug);

  if (!result.success || !result.data) {
    redirect('/');
  }

  const book = result.data;

  return (
    <div className="book-page-container relative">
      <div className="max-w-4xl mx-auto">
        {/* Floating Back Button */}
        <Link href="/" className="back-btn-floating">
          <ChevronLeft className="size-6 text-[#212a3b]" />
        </Link>

          {/* Transcript Area */}
          <VapiControls book={book}/>
      </div>
    </div>
  );
};

export default BookDetailsPage;
