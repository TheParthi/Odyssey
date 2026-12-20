// Planted bug: the walk phase is entered after every all-red, not only after the last phase of the cycle.
// Traffic Signal Control System (lld-36): the reference design in C++.
// State pattern: each signal state knows how long it lasts and what comes next.
#include <cmath>
#include <climits>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

// Stands in for JavaScript's Infinity: a state that lasts until something changes it.
const long long INFINITY_S = LLONG_MAX;
const int NONE = -1;

static std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t i = 0; i < parts.size(); i++) out += (i == 0 ? "" : sep) + parts[i];
  return out;
}

struct Phase {
  std::string name;
  long long green, yellow;
};

class Controller;

class SignalState {
 public:
  virtual ~SignalState() = default;
  virtual std::string describe() const = 0;
  virtual long long duration(const Controller& c) const = 0;
  virtual std::unique_ptr<SignalState> next(const Controller& c) const = 0;
  // The phase a green or yellow state belongs to; NONE for the others.
  virtual int phaseOf() const { return NONE; }
  virtual bool isGreen() const { return false; }
  virtual bool isFlashing() const { return false; }
};

class Controller {
 public:
  std::vector<Phase> phases;
  long long allRed = 0;
  long long walk = 0;  // seconds of the pedestrian phase after each cycle; 0 for none
  long long now = 0;
  int preempt = NONE;
  // Maintenance was requested during a yellow: flash red once that yellow ends.
  mutable bool toFlash = false;
  std::unique_ptr<SignalState> state;
  long long left = 0;

  Controller(const std::vector<odyssey::Op>& specs, long long allRed_, bool allRedWhole, double walk_);
  const Phase& phase(int i) const {
    if (i < 0 || i >= static_cast<int>(phases.size())) odyssey::refuse("No phase " + to_string(i));
    return phases[static_cast<size_t>(i)];
  }
  int index(const std::string& name) const {
    for (size_t i = 0; i < phases.size(); i++) if (phases[i].name == name) return static_cast<int>(i);
    odyssey::refuse("Unknown phase " + name);
  }
  std::string label() const {
    if (state->phaseOf() != NONE) return phase(state->phaseOf()).name + " " + state->describe();
    return state->describe();
  }
  std::string tick(long long seconds, bool whole);
  std::string status() const;
  std::string emergency(const std::string& name);
  std::string clear();
  std::string flash(bool on);
  void enter(std::unique_ptr<SignalState> s) {
    state = std::move(s);
    left = state->duration(*this);
  }
};

class YellowState;

class GreenState : public SignalState {
 public:
  int phase;
  explicit GreenState(int p) : phase(p) {}
  std::string describe() const override { return "green"; }
  long long duration(const Controller& c) const override {
    // An emergency vehicle's direction stays green until the emergency is cleared.
    return c.preempt == phase ? INFINITY_S : c.phase(phase).green;
  }
  std::unique_ptr<SignalState> next(const Controller& c) const override;
  int phaseOf() const override { return phase; }
  bool isGreen() const override { return true; }
};

// A short all-red gap clears the junction before the next direction moves.
class AllRedState : public SignalState {
 public:
  int upcoming;
  explicit AllRedState(int u) : upcoming(u) {}
  std::string describe() const override { return "all red"; }
  long long duration(const Controller& c) const override { return c.allRed; }
  std::unique_ptr<SignalState> next(const Controller& c) const override;
};

// Every vehicle phase is red while pedestrians cross; then the cycle starts again.
class WalkState : public SignalState {
 public:
  std::string describe() const override { return "pedestrians walk"; }
  long long duration(const Controller& c) const override { return c.walk; }
  std::unique_ptr<SignalState> next(const Controller& c) const override { return std::make_unique<GreenState>(c.preempt != NONE ? c.preempt : 0); }
};

std::unique_ptr<SignalState> AllRedState::next(const Controller& c) const {
  // The cycle has ended when the upcoming phase is the first one again: pedestrians cross then.
  if (c.preempt == NONE && c.walk > 0) return std::make_unique<WalkState>();
  return std::make_unique<GreenState>(c.preempt != NONE ? c.preempt : upcoming);
}

class YellowState : public SignalState {
 public:
  int phase;
  explicit YellowState(int p) : phase(p) {}
  std::string describe() const override { return "yellow"; }
  long long duration(const Controller& c) const override { return c.phase(phase).yellow; }
  std::unique_ptr<SignalState> next(const Controller& c) const override;
  int phaseOf() const override { return phase; }
};

std::unique_ptr<SignalState> GreenState::next(const Controller&) const { return std::make_unique<YellowState>(phase); }

class FlashingState : public SignalState {
 public:
  std::string describe() const override { return "flashing red"; }
  long long duration(const Controller&) const override { return INFINITY_S; }
  std::unique_ptr<SignalState> next(const Controller&) const override { return std::make_unique<FlashingState>(); }
  bool isFlashing() const override { return true; }
};

std::unique_ptr<SignalState> YellowState::next(const Controller& c) const {
  // Maintenance requested during this yellow: the junction flashes red once the yellow ends.
  if (c.toFlash) {
    c.toFlash = false;
    return std::make_unique<FlashingState>();
  }
  return std::make_unique<AllRedState>(c.preempt != NONE ? c.preempt : (phase + 1) % static_cast<int>(c.phases.size()));
}

static bool positiveWhole(const odyssey::Op& p, const char* key) {
  const odyssey::Value* v = p.raw(key);
  return v != nullptr && v->kind == odyssey::Value::Int && v->i >= 1;
}

Controller::Controller(const std::vector<odyssey::Op>& specs, long long allRed_, bool allRedWhole, double walk_) {
  if (walk_ != std::floor(walk_) || walk_ < 0) odyssey::refuse("Walk must be a whole number of seconds");
  walk = static_cast<long long>(walk_);
  if (specs.size() < 2) odyssey::refuse("A junction needs at least two phases");
  for (const odyssey::Op& p : specs) {
    if (!positiveWhole(p, "green") || !positiveWhole(p, "yellow")) odyssey::refuse("Green and yellow must be positive whole seconds");
    phases.push_back(Phase{p.str("name"), p.num("green"), p.num("yellow")});
  }
  if (!allRedWhole || allRed_ < 0) odyssey::refuse("All-red must be a whole number of seconds");
  allRed = allRed_;
  enter(std::make_unique<GreenState>(0));
}

std::string Controller::tick(long long seconds, bool whole) {
  if (!whole || seconds < 0) odyssey::refuse("Seconds must be a whole number of at least 0");
  std::vector<std::string> changes;
  long long rest = seconds;
  while (left != INFINITY_S && rest >= left) {
    rest -= left;
    now += left;
    enter(state->next(*this));
    std::string held = left == INFINITY_S && state->isGreen() ? " (held)" : "";
    changes.push_back("t=" + to_string(now) + " " + label() + held);
  }
  if (left != INFINITY_S) left -= rest;
  now += rest;
  return changes.empty() ? "no change (t=" + to_string(now) + ")" : join(changes, "; ");
}

std::string Controller::status() const {
  if (state->isFlashing()) return "t=" + to_string(now) + ": flashing red";
  if (left == INFINITY_S) return "t=" + to_string(now) + ": " + label() + " (held for emergency)";
  return "t=" + to_string(now) + ": " + label() + " (" + to_string(left) + " s left)";
}

std::string Controller::emergency(const std::string& name) {
  int target = index(name);
  if (state->isFlashing() || toFlash) return "refused: signal is in maintenance";
  if (preempt != NONE) return "refused: emergency for " + phase(preempt).name + " already active";
  preempt = target;
  if (state->isGreen()) {
    if (state->phaseOf() == target) {
      left = INFINITY_S;
      return "emergency for " + name + ": " + name + " green held";
    }
    // Cut the current green short, but never skip yellow: drivers need the warning.
    enter(std::make_unique<YellowState>(state->phaseOf()));
    return "emergency for " + name + ": t=" + to_string(now) + " " + label();
  }
  return "emergency for " + name + ": " + name + " green after " + label();
}

std::string Controller::clear() {
  if (preempt == NONE) return "refused: no emergency active";
  preempt = NONE;
  if (state->isGreen() && left == INFINITY_S) {
    left = state->duration(*this);
    return "emergency cleared at t=" + to_string(now) + ": " + label() + " for " + to_string(left) + " s";
  }
  return "emergency cleared at t=" + to_string(now);
}

std::string Controller::flash(bool on) {
  if (on) {
    if (state->isFlashing() || toFlash) return "refused: already in maintenance";
    preempt = NONE;
    // Never skip yellow: a green ends through yellow, and the junction flashes red after it.
    if (state->isGreen()) enter(std::make_unique<YellowState>(state->phaseOf()));
    if (state->phaseOf() != NONE) {  // a yellow (greens were turned yellow just above)
      toFlash = true;
      return "t=" + to_string(now) + " " + label() + " (entering maintenance)";
    }
    enter(std::make_unique<FlashingState>());
    return "t=" + to_string(now) + " " + label() + " (maintenance)";
  }
  if (toFlash) {
    toFlash = false;
    return "t=" + to_string(now) + " maintenance cancelled: " + label();
  }
  if (!state->isFlashing()) return "refused: not in maintenance";
  // Leave through an all-red gap: no direction goes green straight from flashing red.
  enter(std::make_unique<AllRedState>(0));
  return "t=" + to_string(now) + " " + label() + " (leaving maintenance)";
}

static Controller& need(std::unique_ptr<Controller>& c) {
  if (c == nullptr) odyssey::refuse("Set up the junction first");
  return *c;
}

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  std::unique_ptr<Controller> c;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "setup") {
      c = std::make_unique<Controller>(o.objs("phases"), o.num("allRed"), o.isWhole("allRed"), o.has("walk") ? o.dbl("walk") : 0.0);
      long long total = 0;
      std::vector<std::string> parts;
      for (const Phase& p : c->phases) {
        total += p.green + p.yellow + c->allRed;
        parts.push_back(p.name + " " + to_string(p.green) + "+" + to_string(p.yellow));
      }
      total += c->walk;
      out.push_back("cycle: " + join(parts, ", ") + ", all-red " + to_string(c->allRed) + (c->walk > 0 ? ", walk " + to_string(c->walk) : "") + " (" + to_string(total) + " s)");
    } else if (o.op == "tick") out.push_back(need(c).tick(o.num("seconds"), o.isWhole("seconds")));
    else if (o.op == "status") out.push_back(need(c).status());
    else if (o.op == "emergency") out.push_back(need(c).emergency(o.str("phase")));
    else if (o.op == "clear") out.push_back(need(c).clear());
    else if (o.op == "flash") out.push_back(need(c).flash(o.boolean("on")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
