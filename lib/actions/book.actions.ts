"use server"
import {CreateBook, TextSegment} from "@/types";
import {connectToDatabase} from "@/database/mongoose";
import {generateSlug, serializeData} from "@/lib/utils";
import Book from "@/database/models/book.model";
import BookSegment from "@/database/models/book-segment.model";
import {create} from "node:domain";

export const getAllBooks = async () => {
    try {
        await connectToDatabase();

        const books = await Book.find().sort({ createdAt: -1 }).lean();

        return {
            success: true,
            data: serializeData(books),
        }

    } catch (e) {
        console.error('Error Connecting to Database:', e);
        return{
            success: false,
            error: e
        }
    }
}

export const checkBookExist = async (title: string) => {
    try {
        await connectToDatabase();

        const slug = generateSlug(title);

        const existingBook = await Book.findOne({slug}).lean();

        if (existingBook) {
            return {
                exists: true, book: serializeData(existingBook)
            }
        }

        return {
            exists: false,
        }
    } catch (e) {
        console.error("Error Checking Book Exist:", e);
        return{
            exists: false, error: e
        }
    }
}

export const createBook = async (data: CreateBook) => {
    try {
        await connectToDatabase();

        const slug = generateSlug(data.title);

        const existingBook = await Book.findOne({slug}).lean();

        if (existingBook) {
            return {
                success: true,
                data: serializeData(existingBook),
                alreadyExists: true,
            }
        }

        const book = await Book.create({ ...data, slug, totalSegments: data.totalSegments || 0 })
        return {
            success: true,
            data: serializeData(book),
        }

    } catch (e) {
        console.error('Error creating Book:', e);
        if (e instanceof Error) {
            console.error('Error message:', e.message);
            console.error('Error stack:', e.stack);
        }
        return{
            success: false,
            error: serializeData(e),
        }
    }
}

export const saveBookSegments = async (bookId: string, clerkId: string, segments: TextSegment[]) => {
    try {
        await connectToDatabase();

        console.log("Segments count: ", segments.length);
        console.log("First segment sample: ", JSON.stringify(segments[0], null, 2));

        const segmentsToInsert = segments.map(({ text, segmentIndex, pageNumber, wordCount }) => ({
            clerkId, 
            bookId, 
            content: text, 
            segmentIndex, 
            pageNumber, 
            wordCount
        }))

        console.log("Ready to insert many. First document to insert: ", JSON.stringify(segmentsToInsert[0], null, 2));

        const batchSize = 100;
        for (let i = 0; i < segmentsToInsert.length; i += batchSize) {
            const batch = segmentsToInsert.slice(i, i + batchSize);
            console.log(`Inserting batch ${Math.floor(i / batchSize) + 1} of ${Math.ceil(segmentsToInsert.length / batchSize)}`);
            try {
                await BookSegment.insertMany(batch, { ordered: false });
            } catch (batchError: any) {
                console.error(`Error in batch ${Math.floor(i / batchSize) + 1}:`, batchError.message);
                if (batchError.writeErrors) {
                    // Log some details about why it failed but continue with other batches if ordered: false was not enough
                    console.error('Write errors details:', JSON.stringify(batchError.writeErrors.slice(0, 3), null, 2));
                }
                // If it's not just duplicate keys, we might want to know
                if (!batchError.message.includes('E11000')) {
                    throw batchError;
                }
            }
        }

        await Book.findByIdAndUpdate(bookId, { totalSegments: segments.length });
        console.log("Book Segment saved");

        return{
            success: true,
            data: { segmentsCreated: segments.length }
        }
    } catch (e) {
        console.error('Error saving book segments:', e);
        if (e instanceof Error) {
            console.error('Error message:', e.message);
            console.error('Error stack:', e.stack);
        }
        await BookSegment.deleteMany({ bookId });
        // Only delete the book if it was just created (this is tricky because createBook might have returned an existing book, 
        // but here we are in saveBookSegments which is usually called for new books).
        // For now, let's keep the logging to see what happened.
        // await Book.findByIdAndDelete(bookId);
        console.log("Cleanup: Book segments deleted for bookId:", bookId);
        return {
            success: false,
            error: e
        }
    }
}

export const getBookBySlug = async (slug: string) => {
    try {
        await connectToDatabase();

        const book = await Book.findOne({ slug }).lean();

        if (!book) {
            return {
                success: false,
                error: 'Book not found'
            }
        }

        return {
            success: true,
            data: serializeData(book),
        }
    } catch (e) {
        console.error('Error getting book by slug:', e);
        return {
            success: false,
            error: e
        }
    }
}