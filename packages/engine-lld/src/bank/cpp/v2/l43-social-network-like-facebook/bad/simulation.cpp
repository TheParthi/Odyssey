// Planted bug: the close-friends audience lets every friend see the post, ignoring the author's close-friends list.
// Social Network like Facebook (lld-43): the reference design in C++.
// Visibility is decided at read time: the author always sees, a block hides both ways, then the audience decides.
#include <algorithm>
#include <map>
#include <memory>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::string;
using std::to_string;

string plural(long long n, const string& word) { return to_string(n) + " " + word + (n == 1 ? "" : "s"); }

class User {
 public:
  string name;
  explicit User(string n) : name(std::move(n)) {}
  void block(const string& other) { blocked.insert(other); }
  bool blocks(const string& other) const { return blocked.count(other) > 0; }
  void addCloseFriend(const string& friendName) { closeFriends.insert(friendName); }
  bool hasCloseFriend(const string& friendName) const { return closeFriends.count(friendName) > 0; }

 private:
  std::set<string> blocked;
  std::set<string> closeFriends;
};

class FriendGraph {
 public:
  void add(const string& user) { friends[user] = std::set<string>(); }
  bool areFriends(const string& a, const string& b) const {
    auto it = friends.find(a);
    return it != friends.end() && it->second.count(b) > 0;
  }
  bool hasPending(const string& from, const string& to) const { return pending.count(from + ">" + to) > 0; }
  void request(const string& from, const string& to) { pending.insert(from + ">" + to); }
  // Accepting consumes the request; friendship is stored in both directions.
  bool accept(const string& user, const string& from) {
    if (pending.erase(from + ">" + user) == 0) return false;
    if (friends.count(user)) friends[user].insert(from);
    if (friends.count(from)) friends[from].insert(user);
    return true;
  }
  bool remove(const string& a, const string& b) {
    pending.erase(a + ">" + b);
    pending.erase(b + ">" + a);
    bool had = friends.count(a) && friends[a].erase(b) > 0;
    if (friends.count(b)) friends[b].erase(a);
    return had;
  }

 private:
  std::map<string, std::set<string>> friends;
  std::set<string> pending;
};

class Audience {
 public:
  virtual ~Audience() = default;
  virtual bool allows(const User& viewer, const User& author, const FriendGraph& graph) const = 0;
  virtual string label() const = 0;
};

class PublicAudience : public Audience {
 public:
  bool allows(const User&, const User&, const FriendGraph&) const override { return true; }
  string label() const override { return "public"; }
};

class FriendsAudience : public Audience {
 public:
  bool allows(const User& viewer, const User& author, const FriendGraph& graph) const override { return graph.areFriends(viewer.name, author.name); }
  string label() const override { return "friends only"; }
};

class CloseFriendsAudience : public Audience {
 public:
  bool allows(const User& viewer, const User& author, const FriendGraph& graph) const override {
    return graph.areFriends(viewer.name, author.name);
  }
  string label() const override { return "close friends"; }
};

class OnlyMeAudience : public Audience {
 public:
  bool allows(const User&, const User&, const FriendGraph&) const override { return false; }
  string label() const override { return "only me"; }
};

class Comment {
 public:
  User* author;
  string text;
  bool hiddenFrom(const User& viewer) const { return viewer.blocks(author->name) || author->blocks(viewer.name); }
};

class Post {
 public:
  string id;
  long long seq;
  User* author;
  string text;
  long long at;
  std::unique_ptr<Audience> audience;
  std::vector<Comment> comments;
  Post(string i, long long s, User* a, string t, long long when, std::unique_ptr<Audience> aud)
      : id(std::move(i)), seq(s), author(a), text(std::move(t)), at(when), audience(std::move(aud)) {}
  // The new like count, or -1 when the user already liked it.
  long long like(const string& user) {
    if (likes.count(user)) return -1;
    likes.insert(user);
    return static_cast<long long>(likes.size());
  }
  long long addComment(const Comment& c) {
    comments.push_back(c);
    return static_cast<long long>(comments.size());
  }
  string shortText(bool withAuthor) const { return id + (withAuthor ? " " + author->name : "") + " \"" + text + "\""; }

 private:
  std::set<string> likes;
};

class ChronologicalFeed {
 public:
  std::vector<Post*> rank(std::vector<Post*> posts) const {
    std::stable_sort(posts.begin(), posts.end(), [](const Post* a, const Post* b) { return a->at != b->at ? a->at > b->at : a->seq > b->seq; });
    return posts;
  }
};

string joinList(const std::vector<string>& xs) {
  string b;
  for (size_t i = 0; i < xs.size(); i++) b += (i > 0 ? ", " : "") + xs[i];
  return b;
}

class SocialNetwork {
 public:
  string join(const string& name) {
    if (users.count(name)) return "refused: " + name + " already exists";
    users[name] = std::make_unique<User>(name);
    graph.add(name);
    return name + " joined";
  }

  string request(const string& from, const string& to) {
    User& a = user(from);
    User& b = user(to);
    if (from == to) return "refused: cannot befriend yourself";
    if (a.blocks(to) || b.blocks(from)) return "refused: " + from + " cannot reach " + to;
    if (graph.areFriends(from, to)) return "refused: " + from + " and " + to + " are already friends";
    if (graph.hasPending(from, to)) return "refused: request " + from + " → " + to + " already pending";
    // Crossed requests: if the other person already asked, asking back is the same as accepting.
    if (graph.accept(from, to)) return from + " → " + to + ": " + to + " had already asked; now friends";
    graph.request(from, to);
    return from + " → " + to + ": friend request sent";
  }

  string accept(const string& u, const string& from) {
    user(u);
    user(from);
    return graph.accept(u, from) ? u + " accepted " + from + "; now friends" : "refused: no request from " + from + " to " + u;
  }

  string unfriend(const string& u, const string& other) {
    user(u);
    user(other);
    return graph.remove(u, other) ? u + " and " + other + " are no longer friends" : "refused: " + u + " and " + other + " are not friends";
  }

  string addCloseFriend(const string& name, const string& friendName) {
    User& u = user(name);
    user(friendName);
    if (!graph.areFriends(name, friendName)) return "refused: " + friendName + " is not a friend of " + name;
    u.addCloseFriend(friendName);
    return name + " added " + friendName + " to close friends";
  }

  string block(const string& name, const string& other) {
    User& u = user(name);
    user(other);
    if (u.blocks(other)) return "refused: " + name + " already blocked " + other;
    u.block(other);
    return name + " blocked " + other + (graph.remove(name, other) ? "; friendship removed" : "");
  }

  string post(const string& name, const string& text, const string& audience, long long at, bool atWhole) {
    User& u = user(name);
    if (!atWhole || at < 0) odyssey::refuse("Invalid time");
    std::unique_ptr<Audience> policy;
    if (audience == "public") policy = std::make_unique<PublicAudience>();
    else if (audience == "friends") policy = std::make_unique<FriendsAudience>();
    else if (audience == "close") policy = std::make_unique<CloseFriendsAudience>();
    else policy = std::make_unique<OnlyMeAudience>();
    long long seq = static_cast<long long>(order.size()) + 1;
    string label = policy->label();
    auto p = std::make_unique<Post>("p" + to_string(seq), seq, &u, text, at, std::move(policy));
    string id = p->id;
    order.push_back(p.get());
    posts[id] = std::move(p);
    return id + " by " + name + " (" + label + ")";
  }

  string like(const string& name, const string& postId) {
    User& u = user(name);
    Post& p = postById(postId);
    if (!canSee(u, p)) return "refused: " + name + " cannot see " + postId;
    long long n = p.like(name);
    return n < 0 ? "refused: " + name + " already liked " + postId : name + " liked " + postId + " (" + plural(n, "like") + ")";
  }

  string comment(const string& name, const string& postId, const string& text) {
    User& u = user(name);
    Post& p = postById(postId);
    if (!canSee(u, p)) return "refused: " + name + " cannot see " + postId;
    return name + " commented on " + postId + " (" + plural(p.addComment(Comment{&u, text}), "comment") + ")";
  }

  string comments(const string& viewer, const string& postId) {
    User& v = user(viewer);
    Post& p = postById(postId);
    if (!canSee(v, p)) return "refused: " + viewer + " cannot see " + postId;
    std::vector<string> shown;
    for (const Comment& c : p.comments)
      if (!c.hiddenFrom(v)) shown.push_back(c.author->name + " \"" + c.text + "\"");
    return postId + " comments for " + viewer + ": " + (shown.empty() ? string("none") : joinList(shown));
  }

  string profile(const string& viewer, const string& name) {
    User& v = user(viewer);
    User& u = user(name);
    std::vector<Post*> mine;
    for (Post* p : order)
      if (p->author == &u && canSee(v, *p)) mine.push_back(p);
    std::vector<string> visible;
    for (Post* p : ranking.rank(mine)) visible.push_back(p->shortText(false));
    return name + " as seen by " + viewer + ": " + (visible.empty() ? string("nothing visible") : joinList(visible));
  }

  string feed(const string& name, long long limit, bool limitWhole) {
    User& v = user(name);
    if (!limitWhole || limit < 1) odyssey::refuse("Invalid limit");
    std::vector<Post*> candidates;
    for (Post* p : order)
      if ((p->author == &v || graph.areFriends(name, p->author->name)) && canSee(v, *p)) candidates.push_back(p);
    std::vector<Post*> ranked = ranking.rank(candidates);
    std::vector<string> top;
    for (size_t i = 0; i < ranked.size() && static_cast<long long>(i) < limit; i++) top.push_back(ranked[i]->shortText(true));
    return "feed for " + name + ": " + (top.empty() ? string("empty") : joinList(top));
  }

  bool canSee(const User& viewer, const Post& p) const {
    if (&viewer == p.author) return true;
    if (viewer.blocks(p.author->name) || p.author->blocks(viewer.name)) return false;
    return p.audience->allows(viewer, *p.author, graph);
  }

  User& user(const string& name) {
    auto it = users.find(name);
    if (it == users.end()) odyssey::refuse("Unknown user " + name);
    return *it->second;
  }

  Post& postById(const string& id) {
    auto it = posts.find(id);
    if (it == posts.end()) odyssey::refuse("Unknown post " + id);
    return *it->second;
  }

 private:
  std::map<string, std::unique_ptr<User>> users;
  FriendGraph graph;
  std::map<string, std::unique_ptr<Post>> posts;
  std::vector<Post*> order;  // posts in the order they were made
  ChronologicalFeed ranking;
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  SocialNetwork n;
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "join") out.push_back(n.join(o.str("user")));
    else if (o.op == "request") out.push_back(n.request(o.str("from"), o.str("to")));
    else if (o.op == "accept") out.push_back(n.accept(o.str("user"), o.str("from")));
    else if (o.op == "unfriend") out.push_back(n.unfriend(o.str("user"), o.str("other")));
    else if (o.op == "block") out.push_back(n.block(o.str("user"), o.str("other")));
    else if (o.op == "close") out.push_back(n.addCloseFriend(o.str("user"), o.str("friend")));
    else if (o.op == "post") out.push_back(n.post(o.str("user"), o.str("text"), o.str("audience"), o.num("at"), o.isWhole("at")));
    else if (o.op == "like") out.push_back(n.like(o.str("user"), o.str("post")));
    else if (o.op == "comment") out.push_back(n.comment(o.str("user"), o.str("post"), o.str("text")));
    else if (o.op == "comments") out.push_back(n.comments(o.str("viewer"), o.str("post")));
    else if (o.op == "profile") out.push_back(n.profile(o.str("viewer"), o.str("user")));
    else if (o.op == "feed") out.push_back(n.feed(o.str("user"), o.num("limit"), o.isWhole("limit")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
