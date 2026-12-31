import { UP_CATEGORY_SHORT_LABEL, fmtPostDate, type UpPost } from "@/lib/upPosts";
import Countdown from "@/components/Countdown";

export default function UpPostCard({ post, posterClass }: { post: UpPost; posterClass: string }) {
  const categoryLabel = post.category ? UP_CATEGORY_SHORT_LABEL[post.category] : "UP";
  const imageStyle = post.image_url ? { backgroundImage: `url('${post.image_url}')` } : undefined;
  const imageClass = post.image_url ? "card-image poster" : `card-image poster ${posterClass}`;

  const text = (
    <>
      {post.post_date && <p className="card-period num">{fmtPostDate(post.post_date)}</p>}
      <h3>{post.title}</h3>
      {post.description && <p className="card-meta">{post.description}</p>}
    </>
  );

  return (
    <div className="feed-card">
      {post.link_url ? (
        <a href={post.link_url} target="_blank" rel="noopener noreferrer" className="card-image-link">
          <div className={imageClass} style={imageStyle} />
        </a>
      ) : (
        <div className={imageClass} style={imageStyle} />
      )}
      <div className="card-body">
        <div className="card-badges">
          <div className="card-badges-left">
            <span className="card-cat-badge">{categoryLabel}</span>
            {post.tag && <span className="card-dday-badge">{post.tag}</span>}
          </div>
          {post.ends_at && <Countdown target={post.ends_at} />}
        </div>
        {post.link_url ? (
          <a href={post.link_url} target="_blank" rel="noopener noreferrer" className="card-text-link">
            {text}
          </a>
        ) : (
          <div className="card-text-link">{text}</div>
        )}
      </div>
    </div>
  );
}
