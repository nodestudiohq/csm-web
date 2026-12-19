export type PublicReply = {
    id: number;
    name: string;
    url: string | null;
    content: string;
    createdAt: string; // ISO
};

export type PublicComment = PublicReply & { replies: PublicReply[] };

export type CommentFormState = {
    ok?: boolean;
    message?: string;
    error?: string;
    fieldErrors?: Record<string, string[] | undefined>;
    values?: { name: string; email: string; url: string; content: string };
    comment?: PublicReply; // set only when the comment is already approved (shown immediately)
    parentId?: number | null; // top-level comment the new one belongs to
};
