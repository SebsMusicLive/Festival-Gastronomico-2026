export interface RestaurantParticipant {
    id: number;
    restaurant_name: string;
    description: string;
    price: string;
    image_url: string;
    instagram_video_url?: string;
    votes_count?: number;
    maps_url?: string | null;
}

export interface CommentItem {
    id: number;
    participant_id: number;
    author_name: string;
    voter_identifier?: string;
    content: string;
    created_at: string;
}