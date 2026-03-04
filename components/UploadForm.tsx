"use client";

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UploadSchema } from '@/lib/zod';
import { BookUploadFormValues } from '@/types';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Upload, Image as ImageIcon, X } from 'lucide-react';
import {voiceOptions, voiceCategories, DEFAULT_VOICE} from '@/lib/constants';
import LoadingOverlay from '@/components/LoadingOverlay';
import {cn, parsePDFFile} from '@/lib/utils';
import {useAuth} from "@clerk/nextjs";
import { toast } from 'sonner'
import {checkBookExist, createBook, saveBookSegments} from "@/lib/actions/book.actions";
import {useRouter} from "next/navigation";
import {upload} from "@vercel/blob/client";

const UploadForm = () => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { userId } = useAuth();
    const [pdfName, setPdfName] = useState<string | null>(null);
    const [coverName, setCoverName] = useState<string | null>(null);
    const router = useRouter();

    const form = useForm<BookUploadFormValues>({
        resolver: zodResolver(UploadSchema),
        defaultValues: {
            title: '',
            author: '',
            persona: '',
            pdfFile: undefined,
            coverImage: undefined,
        },
    });

    const onSubmit = async (data: BookUploadFormValues) => {
        if(!userId){
           return toast.error('Please Login to Upload');
        }
        setIsSubmitting(true);
        try {
            const existsCheck = await checkBookExist(data.title);
            if (existsCheck.exists && existsCheck.book) {
                toast.info('Book already exists');
                form.reset();
                router.push(`/book/${existsCheck.book.slug}`);
                return;
            }

            const fileTitle = data.title.replace(/\s+/g, '-').toLowerCase();
            const pdfFile = data.pdfFile[0];

            const parsedPdf = await parsePDFFile(pdfFile)

            if (parsedPdf.content.length === 0) {
                toast.error("Failed to parse pdf file");
                return;
            }

            const uploadedPdfBlob = await upload(fileTitle, pdfFile, {
                access: "public",
                handleUploadUrl: '/api/upload',
                contentType: 'application/pdf',
            });

            let coverUrl: string;

            if(data.coverImage && data.coverImage.length > 0){
                const coverFile = data.coverImage[0];
                const uploadedCoverBlob = await upload(`${fileTitle}_cover.png`, coverFile, {
                    access: "public",
                    handleUploadUrl: '/api/upload',
                    contentType: coverFile.type,
                });

                coverUrl = uploadedCoverBlob.url;
            }else {
                const response = await fetch(parsedPdf.cover)
                const data = await response.blob();

                const uploadedCoverBlob = await upload(fileTitle, pdfFile, {
                    access: "public",
                    handleUploadUrl: '/api/upload',
                    contentType: 'image/png',
                });
                coverUrl = uploadedCoverBlob.url;
            }

            const book = await createBook({
                clerkId: userId,
                title: data.title,
                author: data.author,
                persona: data.persona,
                fileURL: uploadedPdfBlob.url,
                fileBlobKey: uploadedPdfBlob.pathname,
                coverURL: coverUrl,
                fileSize: pdfFile.fileSize
            });

            if (!book.success) throw new Error('Failed to create book');

            if (book.alreadyExists) {
                toast.info('Book already exists');
                form.reset();
                router.push(`/book/${existsCheck.book.slug}`);
                return;
            }

            const segments = await saveBookSegments(book.data._id, userId, parsedPdf.content);

            if(!segments.success){
                toast.error("Failed to save book segments")
                throw new Error("Failed to save book segments");
            }

            form.reset();
            router.push(`/`)

        } catch (e){
            console.error(e);
            toast.error("Failed to upload book. Please try again");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="new-book-wrapper">
            {isSubmitting && <LoadingOverlay />}
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                    {/* PDF File Upload */}
                    <FormField
                        control={form.control}
                        name="pdfFile"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="form-label">Book PDF File</FormLabel>
                                <FormControl>
                                    <div className={cn("upload-dropzone relative", pdfName && "upload-dropzone-uploaded")}>
                                        <input
                                            type="file"
                                            accept="application/pdf"
                                            className="absolute inset-0 z-10 cursor-pointer opacity-0"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    field.onChange(file);
                                                    setPdfName(file.name);
                                                }
                                            }}
                                        />
                                        <div className="flex flex-col items-center justify-center text-center">
                                            {pdfName ? (
                                                <div className="flex items-center gap-2">
                                                    <span className="upload-dropzone-text font-medium">{pdfName}</span>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="upload-dropzone-remove h-6 w-6 rounded-full"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            setPdfName(null);
                                                            field.onChange(undefined);
                                                        }}
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <>
                                                    <Upload className="upload-dropzone-icon mb-2 h-10 w-10 text-muted-foreground" />
                                                    <p className="upload-dropzone-text">Click to upload PDF</p>
                                                    <p className="upload-dropzone-hint">PDF file (max 50MB)</p>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    {/* Cover Image Upload */}
                    <FormField
                        control={form.control}
                        name="coverImage"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="form-label">Cover Image (Optional)</FormLabel>
                                <FormControl>
                                    <div className={cn("upload-dropzone relative", coverName && "upload-dropzone-uploaded")}>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="absolute inset-0 z-10 cursor-pointer opacity-0"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    field.onChange(file);
                                                    setCoverName(file.name);
                                                }
                                            }}
                                        />
                                        <div className="flex flex-col items-center justify-center text-center">
                                            {coverName ? (
                                                <div className="flex items-center gap-2">
                                                    <span className="upload-dropzone-text font-medium">{coverName}</span>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="upload-dropzone-remove h-6 w-6 rounded-full"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            setCoverName(null);
                                                            field.onChange(undefined);
                                                        }}
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <>
                                                    <ImageIcon className="upload-dropzone-icon mb-2 h-10 w-10 text-muted-foreground" />
                                                    <p className="upload-dropzone-text">Click to upload cover image</p>
                                                    <p className="upload-dropzone-hint">Leave empty to auto-generate from PDF</p>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    {/* Title Input */}
                    <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="form-label">Title</FormLabel>
                                <FormControl>
                                    <Input
                                        {...field}
                                        placeholder="ex: Rich Dad Poor Dad"
                                        className="form-input"
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    {/* Author Input */}
                    <FormField
                        control={form.control}
                        name="author"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="form-label">Author Name</FormLabel>
                                <FormControl>
                                    <Input
                                        {...field}
                                        placeholder="ex: Robert Kiyosaki"
                                        className="form-input"
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    {/* Voice Selector */}
                    <FormField
                        control={form.control}
                        name="persona"
                        render={({ field }) => (
                            <FormItem className="space-y-4">
                                <FormLabel className="form-label text-xl font-bold">Choose Assistant Voice</FormLabel>
                                <FormControl>
                                    <RadioGroup
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                        className="space-y-6"
                                    >
                                        <div className="space-y-3">
                                            <p className="text-sm font-medium text-muted-foreground">Male Voices</p>
                                            <div className="voice-selector-options grid grid-cols-1 gap-4 md:grid-cols-3">
                                                {voiceCategories.male.map((voiceKey) => {
                                                    const voice = voiceOptions[voiceKey as keyof typeof voiceOptions];
                                                    const isSelected = field.value === voiceKey;
                                                    return (
                                                        <label
                                                            key={voiceKey}
                                                            className={cn(
                                                                "voice-selector-option cursor-pointer",
                                                                isSelected && "voice-selector-option-selected"
                                                            )}
                                                        >
                                                            <div className="flex items-start gap-3">
                                                                <RadioGroupItem value={voiceKey} id={voiceKey} className="mt-1" />
                                                                <div className="flex flex-col">
                                                                    <span className="font-bold text-slate-800">{voice.name}</span>
                                                                    <span className="text-xs leading-relaxed text-slate-500">
                                                                        {voice.description}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            <p className="text-sm font-medium text-muted-foreground">Female Voices</p>
                                            <div className="voice-selector-options grid grid-cols-1 gap-4 md:grid-cols-2">
                                                {voiceCategories.female.map((voiceKey) => {
                                                    const voice = voiceOptions[voiceKey as keyof typeof voiceOptions];
                                                    const isSelected = field.value === voiceKey;
                                                    return (
                                                        <label
                                                            key={voiceKey}
                                                            className={cn(
                                                                "voice-selector-option cursor-pointer",
                                                                isSelected && "voice-selector-option-selected"
                                                            )}
                                                        >
                                                            <div className="flex items-start gap-3">
                                                                <RadioGroupItem value={voiceKey} id={voiceKey} className="mt-1" />
                                                                <div className="flex flex-col">
                                                                    <span className="font-bold text-slate-800">{voice.name}</span>
                                                                    <span className="text-xs leading-relaxed text-slate-500">
                                                                        {voice.description}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </RadioGroup>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <Button
                        type="submit"
                        className="form-btn w-full bg-[#663820] py-8 text-xl font-ibm-plex-serif text-white hover:bg-[#542d1a]"
                        disabled={isSubmitting}
                    >
                        Begin Synthesis
                    </Button>
                </form>
            </Form>
        </div>
    );
};

export default UploadForm;
