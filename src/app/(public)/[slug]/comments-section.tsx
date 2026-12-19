import { connection } from 'next/server';
import { countComments, getCommentsPage } from '@/lib/comments';
import { Comments } from './comments';

export async function CommentsSection({ postId }: { postId: number }) {
    await connection();
    const [{ comments, nextCursor }, total] = await Promise.all([getCommentsPage(postId), countComments(postId)]);

    return <Comments postId={postId} initial={comments} initialCursor={nextCursor} initialTotal={total} />;
}
