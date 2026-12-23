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
  medium: { name: "Medium", icon: "fa-brands fa-medium" },
  community: { name: "ServiceNow Community", icon: "fa-solid fa-users" },
};

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text) element.textContent = text;
  return element;
}

function createLink(url, className) {
  const link = createElement("a", className);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function createPlatformLabel(platform, className) {
  const label = createElement("span", className);
  label.append(createElement("i", `${platform.icon} mr-2`), platform.name);
  return label;
}

function createPostCard(post) {
  const card = createLink(
    post.url,
    "flex flex-col gap-2 p-6 text-left border border-gray-700 rounded-xl hover:bg-[#ffffff14]"
  );
  const date = new Date(post.date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  card.append(
    createPlatformLabel(platforms[post.platform], "text-sm text-gray-300"),
    createElement("h3", "text-xl font-semibold", post.title),
    createElement("p", "text-gray-300", post.summary),
    createElement("span", "mt-auto pt-2 text-sm text-gray-300", date)
  );
  return card;
}

if (posts.length > 0) {
  const newestFirst = [...posts].sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById("blog-posts").append(...newestFirst.map(createPostCard));
  document.getElementById("blog-empty").remove();
}

for (const [key, url] of Object.entries(profiles)) {
  if (!url) continue;
  const link = createLink(
    url,
    "px-6 py-2 border border-gray-700 rounded-full hover:bg-[#ffffff14]"
  );
  link.append(createPlatformLabel(platforms[key], ""));
  document.getElementById("blog-profiles").append(link);
}
