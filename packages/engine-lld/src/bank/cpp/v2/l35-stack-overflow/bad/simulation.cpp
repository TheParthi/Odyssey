// Planted bug: the voter is charged for downvoting questions too, not only answers.
// Stack Overflow (lld-35): the reference design in C++.
// Questions and answers share voting; a vote change applies (new - old) to the author's reputation.
#include <algorithm>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

static std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t i = 0; i < parts.size(); i++) out += (i == 0 ? "" : sep) + parts[i];
  return out;
}

class User {
 public:
  std::string id;
  long long rep = 1;
  explicit User(std::string i) : id(std::move(i)) {}
  // Reputation never drops below 1.
  void adjust(long long delta) { rep = std::max(1LL, rep + delta); }
};

class Post {
 public:
  std::string id;
  User* author;
  // Insertion-ordered votes: voter id -> direction.
  std::vector<std::pair<std::string, long long>> votes;
  Post(std::string i, User* a) : id(std::move(i)), author(a) {}
  virtual ~Post() = default;
  long long score() const {
    long long s = 0;
    for (const auto& v : votes) s += v.second;
    return s;
  }
  virtual long long upvoteWorth() const = 0;
  virtual bool isQuestion() const { return false; }
  long long voteOf(const std::string& user) const {
    for (const auto& v : votes) if (v.first == user) return v.second;
    return 0;
  }
  void setVote(const std::string& user, long long dir) {
    for (auto& v : votes) if (v.first == user) { v.second = dir; return; }
    votes.emplace_back(user, dir);
  }
  void removeVote(const std::string& user) {
    for (size_t i = 0; i < votes.size(); i++) if (votes[i].first == user) { votes.erase(votes.begin() + static_cast<long>(i)); return; }
  }
};

class Answer : public Post {
 public:
  std::string questionId;
  Answer(std::string i, User* a, std::string q) : Post(std::move(i), a), questionId(std::move(q)) {}
  long long upvoteWorth() const override { return 10; }
};

class Question : public Post {
 public:
  std::string title;
  std::vector<std::string> tags;
  std::vector<Answer*> answers;
  Answer* accepted = nullptr;
  Question(std::string i, User* a, std::string t, std::vector<std::string> tg) : Post(std::move(i), a), title(std::move(t)), tags(std::move(tg)) {}
  long long upvoteWorth() const override { return 5; }
  bool isQuestion() const override { return true; }
};

class StandardRules {
 public:
  long long accepted = 15;
  long long downvoteNeeds = 15;
  long long forVote(const Post& post, long long dir) const { return dir == 1 ? post.upvoteWorth() : dir == -1 ? -2 : 0; }
  // What a vote costs the voter: a downvote on an answer costs 1; nothing else costs anything.
  long long forVoter(const Post& post, long long dir) const { return dir == -1 ? -1 : 0; }
};

class Forum {
 public:
  StandardRules rules;
  std::vector<std::unique_ptr<User>> users;
  std::vector<std::unique_ptr<Post>> posts;
  std::vector<Question*> questions;
  explicit Forum(StandardRules r) : rules(r) {}

  std::string join(const std::string& id) {
    if (findUser(id) != nullptr) odyssey::refuse("Duplicate user " + id);
    users.push_back(std::make_unique<User>(id));
    return id + " joined (1 rep)";
  }

  std::string ask(const std::string& id, const std::string& userId, const std::string& title, const std::vector<std::string>& tags) {
    if (tags.empty()) odyssey::refuse("A question needs at least one tag");
    auto q = std::make_unique<Question>(id, &user(userId), title, tags);
    Question* raw = q.get();
    add(std::move(q));
    questions.push_back(raw);
    return id + " by " + userId + ": " + title + " [" + ::join(tags, ", ") + "]";
  }

  std::string answer(const std::string& id, const std::string& questionId, const std::string& userId) {
    Question& q = question(questionId);
    auto a = std::make_unique<Answer>(id, &user(userId), questionId);
    Answer* raw = a.get();
    add(std::move(a));
    q.answers.push_back(raw);
    return id + " on " + questionId + " by " + userId;
  }

  std::string vote(const std::string& userId, const std::string& postId, long long dir) {
    User& voter = user(userId);
    Post& p = post(postId);
    if (p.author == &voter) return "refused: cannot vote on your own post";
    long long old = p.voteOf(userId);
    if (old == dir) return dir == 0 ? "refused: " + userId + " has no vote on " + postId : "refused: " + userId + " already " + (dir == 1 ? "upvoted" : "downvoted") + " " + postId;
    if (dir == -1 && voter.rep < rules.downvoteNeeds) return "refused: downvoting needs " + to_string(rules.downvoteNeeds) + " reputation (" + userId + " has " + to_string(voter.rep) + ")";
    // Changing a vote undoes the old vote's effect and applies the new one.
    p.author->adjust(rules.forVote(p, dir) - rules.forVote(p, old));
    voter.adjust(rules.forVoter(p, dir) - rules.forVoter(p, old));
    if (dir == 0) p.removeVote(userId);
    else p.setVote(userId, dir);
    std::string verb = dir == 1 ? "upvoted" : dir == -1 ? "downvoted" : "removed vote on";
    return userId + " " + verb + " " + postId + " (score " + to_string(p.score()) + "); " + p.author->id + " rep " + to_string(p.author->rep);
  }

  std::string accept(const std::string& questionId, const std::string& answerId, const std::string& userId) {
    Question& q = question(questionId);
    Answer* a = nullptr;
    for (Answer* x : q.answers) if (x->id == answerId) { a = x; break; }
    if (a == nullptr) odyssey::refuse(answerId + " is not an answer to " + questionId);
    if (q.author->id != userId) return "refused: only " + q.author->id + " can accept on " + questionId;
    if (q.accepted == a) return "refused: " + answerId + " is already accepted";
    Answer* was = q.accepted;
    // Self-answers can be accepted but earn nothing.
    if (was != nullptr && was->author != q.author) was->author->adjust(-rules.accepted);
    if (a->author != q.author) a->author->adjust(rules.accepted);
    q.accepted = a;
    std::string prev = was == nullptr ? "" : " (was " + was->id + ")";
    std::string old = was == nullptr || was->author == a->author ? "" : ", " + was->author->id + " rep " + to_string(was->author->rep);
    return questionId + " accepted " + answerId + prev + "; " + a->author->id + " rep " + to_string(a->author->rep) + old;
  }

  std::string search(const std::string& tag) {
    std::vector<Question*> hits;
    for (Question* q : questions) if (std::find(q->tags.begin(), q->tags.end(), tag) != q->tags.end()) hits.push_back(q);
    std::stable_sort(hits.begin(), hits.end(), [](const Question* a, const Question* b) {
      if (a->score() != b->score()) return a->score() > b->score();
      return a->id < b->id;
    });
    if (hits.empty()) return tag + ": no questions";
    std::vector<std::string> parts;
    for (Question* q : hits) parts.push_back(q->id + " (score " + to_string(q->score()) + ", " + to_string(q->answers.size()) + " answer" + (q->answers.size() == 1 ? "" : "s") + ")");
    return tag + ": " + ::join(parts, ", ");
  }

  std::string reputation(const std::string& userId) { return userId + ": " + to_string(user(userId).rep); }

  void add(std::unique_ptr<Post> p) {
    if (findPost(p->id) != nullptr) odyssey::refuse("Duplicate post " + p->id);
    posts.push_back(std::move(p));
  }
  User* findUser(const std::string& id) {
    for (auto& u : users) if (u->id == id) return u.get();
    return nullptr;
  }
  Post* findPost(const std::string& id) {
    for (auto& p : posts) if (p->id == id) return p.get();
    return nullptr;
  }
  User& user(const std::string& id) {
    User* u = findUser(id);
    if (u == nullptr) odyssey::refuse("Unknown user " + id);
    return *u;
  }
  Post& post(const std::string& id) {
    Post* p = findPost(id);
    if (p == nullptr) odyssey::refuse("Unknown post " + id);
    return *p;
  }
  Question& question(const std::string& id) {
    Post& p = post(id);
    if (!p.isQuestion()) odyssey::refuse(id + " is not a question");
    return static_cast<Question&>(p);
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  Forum f{StandardRules{}};
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "user") out.push_back(f.join(o.str("id")));
    else if (o.op == "ask") out.push_back(f.ask(o.str("id"), o.str("user"), o.str("title"), o.strings("tags")));
    else if (o.op == "answer") out.push_back(f.answer(o.str("id"), o.str("question"), o.str("user")));
    else if (o.op == "vote") out.push_back(f.vote(o.str("user"), o.str("post"), o.num("dir")));
    else if (o.op == "accept") out.push_back(f.accept(o.str("question"), o.str("answer"), o.str("user")));
    else if (o.op == "search") out.push_back(f.search(o.str("tag")));
    else if (o.op == "rep") out.push_back(f.reputation(o.str("user")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
