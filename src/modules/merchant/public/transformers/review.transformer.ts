import { Injectable } from '@nestjs/common';

import { Review } from 'src/modules/merchant/reviews/entities/review.entity';

@Injectable()
export class ReviewTransformer {
  // =========================================
  // TRANSFORM LIST
  // =========================================
  toList(reviews: Review[]) {
    return reviews.map((review) => this.toItem(review));
  }

  // =========================================
  // TRANSFORM SINGLE ITEM
  // =========================================
  toItem(review: Review) {
    return {
      id: review.id,

      rating: Number(review.rating),

      comment: review.comment,

      created_at: review.created_at,

      user: review.user
        ? {
            id: review.user.id,

            name: review.user.name,

            email: review.user.email,

            profilePhoto: review.user.profilePhoto || null,
          }
        : null,
    };
  }
}
