// Planted bug: each family member gets a fresh FamilyPlan, so the skips are not shared across the family.
// Music Streaming Service like Spotify (lld-47): the reference design in C++.
// Tiers decide skips and ads; a play counts when the track ends or after 30 seconds of listening.
#include <deque>
#include <map>
#include <memory>
#include <set>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using std::string;
using std::to_string;

const long long COUNTED_AFTER_SECS = 30;
const long long NO_LIMIT = -1;  // a tier value meaning "no limit" / "no ads"

string joinWith(const std::vector<string>& xs, const string& sep) {
  string b;
  for (size_t i = 0; i < xs.size(); i++) b += (i > 0 ? sep : "") + xs[i];
  return b;
}

class Track {
 public:
  string id, title, artist;
  long long secs;
  string label() const { return id + " \"" + title + "\" (" + artist + ")"; }
  string length() const {
    long long s = secs % 60;
    return to_string(secs / 60) + ":" + (s < 10 ? "0" : "") + to_string(s);
  }
};

const long long SHARED_SKIPS = 3;

class FamilyPlan {
 public:
  string name;
  explicit FamilyPlan(string n) : name(std::move(n)) {}
  // The whole family shares one pool; starting a playlist does not refill it.
  bool takeSkip() {
    if (skipsUsed >= SHARED_SKIPS) return false;
    skipsUsed += 1;
    return true;
  }

 private:
  long long skipsUsed = 0;
};

// What a subscription tier allows; NO_LIMIT means "no limit" / "no ads".
class Tier {
 public:
  virtual ~Tier() = default;
  virtual string name() const = 0;
  virtual long long skipsPerSession() const = 0;
  virtual long long adEvery() const = 0;
  // The shared family plan, or nullptr for tiers that have none.
  virtual FamilyPlan* plan() const { return nullptr; }
};

class FreeTier : public Tier {
 public:
  string name() const override { return "free"; }
  long long skipsPerSession() const override { return 2; }
  long long adEvery() const override { return 2; }
};

class PremiumTier : public Tier {
 public:
  string name() const override { return "premium"; }
  long long skipsPerSession() const override { return NO_LIMIT; }
  long long adEvery() const override { return NO_LIMIT; }
};

// A family member's tier: no per-session limit and no ads, but skips come from the shared plan.
class FamilyTier : public Tier {
 public:
  explicit FamilyTier(FamilyPlan* p) : shared(p) {}
  string name() const override { return "family " + shared->name; }
  long long skipsPerSession() const override { return NO_LIMIT; }
  long long adEvery() const override { return NO_LIMIT; }
  FamilyPlan* plan() const override { return shared; }

 private:
  FamilyPlan* shared;
};

class User {
 public:
  string name;
  std::unique_ptr<Tier> tier;
  User(string n, std::unique_ptr<Tier> t) : name(std::move(n)), tier(std::move(t)) {}
  string describe() const { return name + " joined (" + tier->name() + ")"; }
};

class Playlist {
 public:
  string name;
  User* owner;
  std::vector<Track*> tracks;
  Playlist(string n, User* o, std::vector<Track*> ts) : name(std::move(n)), owner(o), tracks(std::move(ts)) {}
  bool canEdit(User* u) const { return u == owner || collaborators.count(u) > 0; }
  void share(User* u) { collaborators.insert(u); }
  long long add(Track* t) {
    tracks.push_back(t);
    return static_cast<long long>(tracks.size());
  }

 private:
  std::set<User*> collaborators;
};

// Arranges a context's tracks for playing, starting from first.
class PlayOrder {
 public:
  virtual ~PlayOrder() = default;
  virtual std::vector<Track*> arrange(const std::vector<Track*>& tracks, Track* first) = 0;
};

class SequentialOrder : public PlayOrder {
 public:
  std::vector<Track*> arrange(const std::vector<Track*>& tracks, Track*) override { return tracks; }
};

class ShuffledOrder : public PlayOrder {
 public:
  explicit ShuffledOrder(long long s) : seed(s) {}
  // Fisher–Yates with a tiny seeded generator, so a given seed always gives the same order.
  std::vector<Track*> arrange(const std::vector<Track*>& tracks, Track* first) override {
    std::vector<Track*> rest;
    for (Track* x : tracks)
      if (x != first) rest.push_back(x);
    for (long long i = static_cast<long long>(rest.size()) - 1; i >= 1; i -= 1) {
      seed = (seed * 7 + 3) % 11;
      long long j = seed % (i + 1);
      if (j < 0) odyssey::refuse("Invalid shuffle seed");
      std::swap(rest[i], rest[j]);
    }
    std::vector<Track*> out{first};
    out.insert(out.end(), rest.begin(), rest.end());
    return out;
  }

 private:
  long long seed;
};

class PlayCounter {
 public:
  // finished is true when the track played to its end (listened is then ignored).
  bool record(Track* track, bool finished, long long listened) {
    if (!finished && listened < COUNTED_AFTER_SECS) return false;
    counts[track] += 1;
    return true;
  }
  string report(const std::vector<Track*>& catalogue) const {
    std::vector<string> parts;
    for (Track* x : catalogue) {
      auto it = counts.find(x);
      parts.push_back(x->id + " " + to_string(it == counts.end() ? 0 : it->second));
    }
    return "plays: " + joinWith(parts, ", ");
  }

 private:
  std::map<Track*, long long> counts;
};

class Player {
 public:
  User* user;
  Player(User* u, PlayCounter* c) : user(u), counter(c) {}

  string play(Playlist& p) {
    if (p.tracks.empty()) return "refused: " + p.name + " is empty";
    // Playing takes a snapshot of the playlist; later edits apply to the next play.
    SequentialOrder seq;
    order = seq.arrange(p.tracks, p.tracks[0]);
    pos = 0;
    contextName = p.name;
    current = order.empty() ? nullptr : order[0];
    skipsUsed = 0;
    return user->name + ": now playing " + playing().label();
  }

  string enqueue(Track* t) {
    queue.push_back(t);
    return user->name + " queued " + t->id + " (" + to_string(queue.size()) + " in queue)";
  }

  string end() {
    Track* cur = current;
    if (cur == nullptr) return "refused: " + user->name + " is not playing anything";
    bool counted = counter->record(cur, true, 0);
    return user->name + ": " + cur->id + " played" + advance(true, counted);
  }

  string skip(long long listened, bool listenedWhole) {
    Track* cur = current;
    if (cur == nullptr) return "refused: " + user->name + " is not playing anything";
    if (!listenedWhole || listened < 0 || listened > cur->secs) odyssey::refuse("Invalid listen time");
    FamilyPlan* plan = user->tier->plan();
    if (plan != nullptr && !plan->takeSkip()) return "refused: " + user->name + " has no skips left (family " + plan->name + ": " + to_string(SHARED_SKIPS) + " shared)";
    long long limit = user->tier->skipsPerSession();
    if (limit != NO_LIMIT && skipsUsed >= limit) return "refused: " + user->name + " has no skips left (" + user->tier->name() + " tier: " + to_string(limit) + " per session)";
    skipsUsed += 1;
    bool counted = counter->record(cur, false, listened);
    return user->name + ": skipped " + cur->id + " after " + to_string(listened) + " s (" + (counted ? "counted" : "not counted") + ")" + advance(false, counted);
  }

  string setRepeat(const string& mode) {
    repeat = mode;
    return user->name + ": repeat " + mode;
  }

  string shuffle(long long seed) {
    Track* cur = current;
    if (cur == nullptr) return "refused: " + user->name + " is not playing anything";
    ShuffledOrder shuffled(seed);
    order = shuffled.arrange(order, cur);
    pos = 0;
    std::vector<string> next;
    for (size_t i = 1; i < order.size(); i++) next.push_back(order[i]->id);
    return user->name + ": shuffle on (seed " + to_string(seed) + "), up next " + joinWith(next, ", ");
  }

  // Next track: repeat-one (natural end only), then the user's queue, then the context, wrapping on repeat-all.
  string advance(bool natural, bool counted) {
    Track* next = nullptr;
    if (natural && repeat == "one") next = current;
    else if (!queue.empty()) {
      next = queue.front();
      queue.pop_front();
    } else if (pos + 1 < order.size()) {
      pos += 1;
      next = order[pos];
    } else if (repeat == "all") {
      pos = 0;
      next = order.empty() ? nullptr : order[0];
    }
    current = next;
    if (next == nullptr) return "; end of " + contextName;
    long long every = user->tier->adEvery();
    string ad;
    if (counted && every != NO_LIMIT) {
      sinceAd += 1;
      if (sinceAd >= every) {
        sinceAd = 0;
        ad = "; ad break";
      }
    }
    return ad + "; now playing " + next->label();
  }

  Track& playing() {
    if (current == nullptr) odyssey::refuse("Nothing playing");
    return *current;
  }

 private:
  PlayCounter* counter;
  std::vector<Track*> order;
  size_t pos = 0;
  Track* current = nullptr;
  string contextName;
  std::deque<Track*> queue;
  string repeat = "off";
  long long skipsUsed = 0;
  long long sinceAd = 0;
};

class StreamingService {
 public:
  string addTrack(const string& id, const string& title, const string& artist, long long secs, bool secsWhole) {
    if (!secsWhole || secs < 1) odyssey::refuse("Track length must be positive");
    owned.push_back(std::make_unique<Track>(Track{id, title, artist, secs}));
    Track* tr = owned.back().get();
    bool known = false;
    for (auto& e : tracks)
      if (e.first == id) { e.second = tr; known = true; }
    if (!known) tracks.emplace_back(id, tr);
    return "track " + id + " \"" + title + "\" by " + artist + " (" + tr->length() + ")";
  }

  string addUser(const string& name, const string& tier, const string* plan) {
    std::unique_ptr<Tier> t;
    if (tier == "family") {
      if (plan == nullptr) odyssey::refuse("A family user needs a plan");
      auto it = plans.find(*plan);
      if (it != plans.end()) retiredPlans.push_back(std::move(it->second));
      it = plans.insert_or_assign(*plan, std::make_unique<FamilyPlan>(*plan)).first;
      t = std::make_unique<FamilyTier>(it->second.get());
    } else if (tier == "free") t = std::make_unique<FreeTier>();
    else t = std::make_unique<PremiumTier>();
    allUsers.push_back(std::make_unique<User>(name, std::move(t)));
    users[name] = allUsers.back().get();
    return allUsers.back()->describe();
  }

  string createPlaylist(const string& name0, const string& name, const std::vector<string>& ids) {
    User& u = user(name0);
    if (playlists.count(name)) return "refused: playlist " + name + " exists";
    std::vector<Track*> list;
    for (const string& id : ids) list.push_back(&track(id));
    playlists[name] = std::make_unique<Playlist>(name, &u, list);
    return name0 + " created " + name + " (" + to_string(ids.size()) + " tracks)";
  }

  string share(const string& owner, const string& name, const string& other) {
    User& o = user(owner);
    Playlist& p = playlist(name);
    if (p.owner != &o) return "refused: only " + p.owner->name + " can share " + name;
    p.share(&user(other));
    return owner + " shared " + name + " with " + other;
  }

  string add(const string& name0, const string& name, const string& trackId) {
    User& u = user(name0);
    Playlist& p = playlist(name);
    Track& tr = track(trackId);
    if (!p.canEdit(&u)) return "refused: " + name0 + " cannot edit " + name;
    return name0 + " added " + trackId + " to " + name + " (" + to_string(p.add(&tr)) + " tracks)";
  }

  Player& player(const string& name) {
    User* u = &user(name);
    auto it = players.find(u);
    if (it == players.end()) it = players.emplace(u, std::make_unique<Player>(u, &counter)).first;
    return *it->second;
  }

  Playlist& playlist(const string& name) {
    auto it = playlists.find(name);
    if (it == playlists.end()) odyssey::refuse("Unknown playlist " + name);
    return *it->second;
  }

  Track& track(const string& id) {
    for (auto& e : tracks)
      if (e.first == id) return *e.second;
    odyssey::refuse("Unknown track " + id);
  }

  string plays() const {
    std::vector<Track*> catalogue;
    for (const auto& e : tracks) catalogue.push_back(e.second);
    return counter.report(catalogue);
  }

  User& user(const string& name) {
    auto it = users.find(name);
    if (it == users.end()) odyssey::refuse("Unknown user " + name);
    return *it->second;
  }

 private:
  std::vector<std::unique_ptr<Track>> owned;
  std::vector<std::pair<string, Track*>> tracks;  // the catalogue, in the order ids were first added
  std::vector<std::unique_ptr<User>> allUsers;
  std::map<string, User*> users;
  std::map<string, std::unique_ptr<FamilyPlan>> plans;
  std::vector<std::unique_ptr<FamilyPlan>> retiredPlans;  // earlier plans stay alive for the members who hold them
  std::map<string, std::unique_ptr<Playlist>> playlists;
  std::map<User*, std::unique_ptr<Player>> players;
  PlayCounter counter;
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  StreamingService s;
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "track") out.push_back(s.addTrack(o.str("id"), o.str("title"), o.str("artist"), o.num("secs"), o.isWhole("secs")));
    else if (o.op == "user") {
      string plan = o.has("plan") ? o.str("plan") : string();
      out.push_back(s.addUser(o.str("name"), o.str("tier"), o.has("plan") ? &plan : nullptr));
    }
    else if (o.op == "playlist") out.push_back(s.createPlaylist(o.str("user"), o.str("name"), o.strings("tracks")));
    else if (o.op == "share") out.push_back(s.share(o.str("owner"), o.str("playlist"), o.str("with")));
    else if (o.op == "add") out.push_back(s.add(o.str("user"), o.str("playlist"), o.str("track")));
    else if (o.op == "play") {
      Player& p = s.player(o.str("user"));
      out.push_back(p.play(s.playlist(o.str("playlist"))));
    } else if (o.op == "queue") {
      Player& p = s.player(o.str("user"));
      out.push_back(p.enqueue(&s.track(o.str("track"))));
    } else if (o.op == "end") out.push_back(s.player(o.str("user")).end());
    else if (o.op == "skip") {
      Player& p = s.player(o.str("user"));
      // A missing listen time is not a whole number, so skip() refuses it once it knows a track is playing.
      out.push_back(p.skip(o.has("listened") ? o.num("listened") : 0, o.has("listened") && o.isWhole("listened")));
    } else if (o.op == "repeat") out.push_back(s.player(o.str("user")).setRepeat(o.str("mode")));
    else if (o.op == "shuffle") out.push_back(s.player(o.str("user")).shuffle(o.num("seed")));
    else if (o.op == "plays") out.push_back(s.plays());
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
