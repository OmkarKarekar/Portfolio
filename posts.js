// Blog posts shown in the "Blog" section of the site.
//
// To add a post, copy the example below into the `posts` list, fill it in and
// push. Order doesn't matter: the newest date is always shown first.
//
//   {
//     title: "Title of the post",
//     summary: "One or two sentences on what it covers.",
//     url: "https://link-to-the-post",
//     date: "2027-01-15",        // year-month-day
//     platform: "medium",        // "medium" or "community"
//   },

const posts = [

];

// Your profile pages. A follow button appears for each one that is filled in.
const profiles = {
  medium: "",
  community: "",
};

const platforms = {
  medium: "Medium",
  community: "ServiceNow Community",
};

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text) element.textContent = text;
  return element;
}

function createLink(url, className, text) {
  const link = createElement("a", className, text);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function createPostCard(post) {
  const card = createLink(post.url, "post");
  card.dataset.tilt = "";
  const date = new Date(post.date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  const face = createElement("div", "tilt");
  face.append(
    createElement("span", "post-meta", platforms[post.platform]),
    createElement("h3", "", post.title),
    createElement("p", "", post.summary),
    createElement("span", "post-meta", date)
  );
  card.append(face);
  return card;
}

if (posts.length > 0) {
  const newestFirst = [...posts].sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById("blog-posts").append(...newestFirst.map(createPostCard));
  document.getElementById("blog-empty").remove();
}

for (const [key, url] of Object.entries(profiles)) {
  if (!url) continue;
  document
    .getElementById("blog-profiles")
    .append(createLink(url, "button button-line", `Follow on ${platforms[key]}`));
}
