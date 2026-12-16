// Planted bug: a wide on a free hit uses the free hit up, so the next legal ball can be bowled or caught.
// CricInfo (lld-44): the reference design in C++.
// Ball holds every scoring rule for one delivery; commentary and partnerships observe each ball.
#include <memory>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::string;
using std::to_string;

string oversText(long long balls) { return balls % 6 == 0 ? to_string(balls / 6) : to_string(balls / 6) + "." + to_string(balls % 6); }
string runsText(long long n) { return n == 0 ? "no run" : n == 1 ? "1 run" : n == 4 ? "FOUR" : n == 6 ? "SIX" : to_string(n) + " runs"; }

string joinWith(const std::vector<string>& xs, const string& sep) {
  string b;
  for (size_t i = 0; i < xs.size(); i++) b += (i > 0 ? sep : "") + xs[i];
  return b;
}

// Every scoring rule for one delivery. extra is "", "wide" or "noball"; out is "" or how the batter was out.
class Ball {
 public:
  long long runs;
  string extra;
  string out;
  bool legal() const { return extra.empty(); }
  long long total() const { return runs + (extra.empty() ? 0 : 1); }
  long long batterRuns() const { return extra == "wide" ? 0 : runs; }
  bool faced() const { return extra != "wide"; }
  bool bowlerWicket() const { return out == "bowled" || out == "caught"; }
};

class Team {
 public:
  string name;
  std::vector<string> players;
  bool has(const string& player) const {
    for (const string& p : players)
      if (p == player) return true;
    return false;
  }
};

class Batter {
 public:
  string name;
  long long runs = 0;
  long long balls = 0;
  bool isOut = false;
  string out;
  explicit Batter(string n) : name(std::move(n)) {}
  void face(const Ball& b) {
    if (b.faced()) balls += 1;
    runs += b.batterRuns();
  }
  string card() const { return name + " " + to_string(runs) + (isOut ? "" : "*") + " (" + to_string(balls) + ")"; }
};

class Bowler {
 public:
  string name;
  long long balls = 0;
  long long runs = 0;
  long long wickets = 0;
  explicit Bowler(string n) : name(std::move(n)) {}
  void bowl(const Ball& b) {
    if (b.legal()) balls += 1;
    runs += b.total();
    if (b.bowlerWicket()) wickets += 1;
  }
  string figures() const { return name + " " + oversText(balls) + "-" + to_string(runs) + "-" + to_string(wickets); }
};

struct BallEvent {
  string label;
  string bowler;
  const Batter& batter;
  const Ball& ball;
};

// Observes each delivery and adds its part of the line.
class BallListener {
 public:
  virtual ~BallListener() = default;
  virtual string onBall(const BallEvent& e) = 0;
};

class Commentary : public BallListener {
 public:
  string onBall(const BallEvent& e) override {
    const Ball& b = e.ball;
    std::vector<string> parts;
    if (b.extra == "wide") parts.push_back("wide +" + to_string(b.total()));
    else {
      if (b.extra == "noball") parts.push_back("no-ball +1");
      if (b.runs > 0 || (b.out.empty() && b.extra.empty())) parts.push_back(runsText(b.runs));
    }
    if (!b.out.empty()) parts.push_back("OUT " + b.out + " (" + e.batter.name + " " + to_string(e.batter.runs) + " off " + to_string(e.batter.balls) + ")");
    return e.label + " " + e.bowler + " to " + e.batter.name + ": " + joinWith(parts, ", ");
  }
};

class PartnershipTracker : public BallListener {
 public:
  string onBall(const BallEvent& e) override {
    runs += e.ball.total();
    if (e.ball.out.empty()) return "";
    long long ended = runs;
    runs = 0;
    return "; partnership " + to_string(ended);
  }

 private:
  long long runs = 0;
};

class Innings {
 public:
  const Team& batting;
  const Team& bowling;
  long long maxOvers;
  bool hasTarget;
  long long target;
  std::vector<std::unique_ptr<Batter>> batters;
  size_t striker = 0;
  size_t nonStriker = 1;
  std::vector<std::unique_ptr<Bowler>> bowlers;  // in the order they first bowled
  Bowler* current = nullptr;
  string lastOver;
  std::vector<std::unique_ptr<BallListener>> listeners;
  long long legal = 0;
  long long runs = 0;
  long long wickets = 0;
  long long extras = 0;
  bool freeHit = false;

  Innings(const Team& bat, const Team& bowl, long long overs, bool withTarget, long long tgt)
      : batting(bat), bowling(bowl), maxOvers(overs), hasTarget(withTarget), target(tgt) {
    for (size_t i = 0; i < 2 && i < bat.players.size(); i++) batters.push_back(std::make_unique<Batter>(bat.players[i]));
    listeners.push_back(std::make_unique<Commentary>());
    listeners.push_back(std::make_unique<PartnershipTracker>());
  }

  string setBowler(const string& name) {
    if (!bowling.has(name)) odyssey::refuse(name + " is not in the fielding side");
    if (current != nullptr) return "refused: " + current->name + " is bowling this over";
    // Laws of cricket: nobody bowls two overs in a row.
    if (lastOver == name) return "refused: " + name + " bowled the last over";
    Bowler* b = nullptr;
    for (const auto& x : bowlers)
      if (x->name == name) b = x.get();
    if (b == nullptr) {
      bowlers.push_back(std::make_unique<Bowler>(name));
      b = bowlers.back().get();
    }
    current = b;
    return name + " to bowl over " + to_string(legal / 6 + 1);
  }

  string deliver(const Ball& ball) {
    Bowler* bowler = current;
    if (bowler == nullptr) return "refused: choose a bowler for over " + to_string(legal / 6 + 1);
    if (!ball.extra.empty() && !ball.out.empty() && ball.out != "runout") return string("refused: a ") + (ball.extra == "wide" ? "wide" : "no-ball") + " can only end in a run out";
    if (freeHit && (ball.out == "bowled" || ball.out == "caught")) return "refused: free hit, the batter cannot be " + ball.out;
    // A no-ball makes the next delivery a free hit; a wide keeps it; a legal ball uses it up.
    if (ball.extra == "noball") freeHit = true;
    else freeHit = false;
    string label = to_string(legal / 6) + "." + to_string(legal % 6 + 1);
    Batter& batter = at(striker);
    batter.face(ball);
    bowler->bowl(ball);
    runs += ball.total();
    extras += ball.total() - ball.batterRuns();
    if (ball.legal()) legal += 1;
    if (!ball.out.empty()) {
      batter.isOut = true;
      batter.out = ball.out;
      wickets += 1;
    }
    string line;
    BallEvent e{label, bowler->name, batter, ball};
    for (const auto& l : listeners) line += l->onBall(e);
    if (done()) return line;
    if (!ball.out.empty()) {
      if (batters.size() >= batting.players.size()) odyssey::refuse("No batter left");
      batters.push_back(std::make_unique<Batter>(batting.players[batters.size()]));
      striker = batters.size() - 1;
    }
    if (ball.runs % 2 == 1) swap();
    // End of over: the batters stay where they are, so the other one faces the next over.
    if (ball.legal() && legal % 6 == 0) {
      swap();
      lastOver = bowler->name;
      current = nullptr;
      return line + "; end of over " + to_string(legal / 6) + ": " + score();
    }
    return line;
  }

  bool done() const {
    return wickets == static_cast<long long>(batting.players.size()) - 1 || legal == maxOvers * 6 || (hasTarget && runs >= target);
  }

  string score() const { return batting.name + " " + to_string(runs) + "/" + to_string(wickets) + " (" + oversText(legal) + " ov)"; }

  string card() const {
    std::vector<string> bat, bowl;
    for (const auto& b : batters) bat.push_back(b->card());
    for (const auto& b : bowlers) bowl.push_back(b->figures());
    return score() + ": " + joinWith(bat, ", ") + ", extras " + to_string(extras) + " | " + joinWith(bowl, ", ");
  }

  void swap() { std::swap(striker, nonStriker); }

  Batter& at(size_t i) {
    if (i >= batters.size()) odyssey::refuse("No batter");
    return *batters[i];
  }
};

class Match {
 public:
  Team home, away;
  long long overs;
  std::vector<std::unique_ptr<Innings>> innings;
  string result;

  Match(Team h, Team a, long long ov, bool oversWhole) : home(std::move(h)), away(std::move(a)), overs(ov) {
    if (!oversWhole || overs < 1 || overs > 50) odyssey::refuse("Overs must be 1–50");
    if (home.players.size() < 2 || away.players.size() < 2) odyssey::refuse("Each team needs at least two players");
    std::set<string> all(home.players.begin(), home.players.end());
    all.insert(away.players.begin(), away.players.end());
    if (all.size() != home.players.size() + away.players.size()) odyssey::refuse("Player names must be unique");
    innings.push_back(std::make_unique<Innings>(home, away, overs, false, 0));
  }

  string describe() const {
    return home.name + " vs " + away.name + ", " + to_string(overs) + " over" + (overs == 1 ? "" : "s") + " a side; " + home.name + " bat first";
  }

  string bowler(const string& name) {
    if (!result.empty()) return "refused: match over";
    return now().setBowler(name);
  }

  string ball(const Ball& b) {
    if (!result.empty()) return "refused: match over";
    Innings& inn = now();
    string line = inn.deliver(b);
    if (line.rfind("refused", 0) == 0 || !inn.done()) return line;
    if (innings.size() == 1) {
      long long target = inn.runs + 1;
      innings.push_back(std::make_unique<Innings>(away, home, overs, true, target));
      return line + "; innings over: " + inn.score() + "; " + away.name + " need " + to_string(target) + " from " + to_string(overs * 6) + " balls";
    }
    result = decide(inn);
    return line + "; innings over: " + inn.score() + "; " + result;
  }

  string score() {
    Innings& inn = now();
    string tail = !result.empty() ? " — " + result : inn.hasTarget ? "; need " + to_string(inn.target - inn.runs) + " from " + to_string(overs * 6 - inn.legal) + " balls" : "";
    std::vector<string> parts;
    for (const auto& i : innings) parts.push_back(i->score());
    return joinWith(parts, " | ") + tail;
  }

  string card(long long n) {
    if (n < 1 || n > static_cast<long long>(innings.size())) odyssey::refuse("No innings " + to_string(n));
    return innings[n - 1]->card();
  }

  // The chasing side wins by wickets in hand; the side batting first wins by the run margin.
  string decide(const Innings& chase) const {
    long long target = chase.hasTarget ? chase.target : 0;
    if (chase.runs >= target) {
      long long left = static_cast<long long>(chase.batting.players.size()) - 1 - chase.wickets;
      return chase.batting.name + " won by " + to_string(left) + " wicket" + (left == 1 ? "" : "s");
    }
    if (chase.runs == target - 1) return "match tied";
    long long margin = target - 1 - chase.runs;
    return chase.bowling.name + " won by " + to_string(margin) + " run" + (margin == 1 ? "" : "s");
  }

  Innings& now() {
    if (innings.empty()) odyssey::refuse("No innings");
    return *innings.back();
  }
};

Team team(const odyssey::Op& spec) { return Team{spec.str("name"), spec.strings("players")}; }

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  std::unique_ptr<Match> m;
  auto need = [&]() -> Match& {
    if (!m) odyssey::refuse("Start a match first");
    return *m;
  };
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "start") {
      m = std::make_unique<Match>(team(o.obj("home")), team(o.obj("away")), o.num("overs"), o.isWhole("overs"));
      out.push_back(m->describe());
    } else if (o.op == "bowler") out.push_back(need().bowler(o.str("name")));
    else if (o.op == "ball") {
      if (!o.has("runs") || !o.isWhole("runs") || o.num("runs") < 0 || o.num("runs") > 6) odyssey::refuse("Runs must be 0–6");
      Ball b{o.num("runs"), o.has("extra") ? o.str("extra") : string(), o.has("out") ? o.str("out") : string()};
      out.push_back(need().ball(b));
    } else if (o.op == "score") out.push_back(need().score());
    else if (o.op == "card") out.push_back(need().card(o.num("innings")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
