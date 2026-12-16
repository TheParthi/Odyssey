// Planted bug: the assignee can approve their own review, because the approval check reuses canBeChangedBy instead of canApprove.
// Task Management System (lld-38): the reference design in C++.
// The workflow is data (MOVES); an activity log listens to every change; sort orders are strategies.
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

// Which moves are legal from each status.
static const std::vector<std::pair<std::string, std::vector<std::string>>> MOVES = {
    {"todo", {"in-progress"}},
    {"in-progress", {"todo", "in-review", "done"}},
    {"in-review", {"done", "in-progress"}},
    {"done", {"todo"}},
};

static const std::vector<std::string>* movesFrom(const std::string& status) {
  for (const auto& m : MOVES) if (m.first == status) return &m.second;
  return nullptr;
}

class Task {
 public:
  std::string id, title, creator, priority;
  long long due;
  std::vector<Task*> dependsOn;
  std::string status = "todo";
  bool assigned = false;
  std::string assignee;
  Task(std::string i, std::string t, std::string c, std::string p, long long d, std::vector<Task*> deps)
      : id(std::move(i)), title(std::move(t)), creator(std::move(c)), priority(std::move(p)), due(d), dependsOn(std::move(deps)) {}
  // Approving a review is the creator's call alone.
  bool canApprove(const std::string& user) const { return user == creator; }
  bool canBeChangedBy(const std::string& user) const { return user == creator || (assigned && user == assignee); }
  // The first dependency not yet done, or nullptr.
  Task* waitingFor() const {
    for (Task* d : dependsOn) if (d->status != "done") return d;
    return nullptr;
  }
  std::string summary() const { return id + " [" + status + ", " + priority + ", due " + to_string(due) + "]"; }
};

class TaskListener {
 public:
  virtual ~TaskListener() = default;
  virtual void onChange(const Task& task, const std::string& entry) = 0;
};

class ActivityLog : public TaskListener {
 public:
  std::vector<std::pair<std::string, std::vector<std::string>>> entries;
  void onChange(const Task& task, const std::string& entry) override {
    for (auto& e : entries) if (e.first == task.id) { e.second.push_back(entry); return; }
    entries.emplace_back(task.id, std::vector<std::string>{entry});
  }
  std::vector<std::string> of(const Task& task) const {
    for (const auto& e : entries) if (e.first == task.id) return e.second;
    return {};
  }
};

class TaskOrder {
 public:
  virtual ~TaskOrder() = default;
  // Negative, zero or positive, like a JavaScript comparator.
  virtual int compare(const Task& a, const Task& b) const = 0;
};

class ByDue : public TaskOrder {
 public:
  int compare(const Task& a, const Task& b) const override {
    if (a.due != b.due) return a.due < b.due ? -1 : 1;
    return a.id.compare(b.id) < 0 ? -1 : a.id == b.id ? 0 : 1;
  }
};

class ByPriority : public TaskOrder {
 public:
  static int rank(const std::string& p) {
    if (p == "high") return 0;
    if (p == "medium") return 1;
    if (p == "low") return 2;
    return -1;
  }
  int compare(const Task& a, const Task& b) const override {
    int ra = rank(a.priority), rb = rank(b.priority);
    // An unknown priority compares as equal (JavaScript gets NaN there and falls through).
    if (ra >= 0 && rb >= 0 && ra != rb) return ra - rb;
    return ByDue().compare(a, b);
  }
};

class TaskBoard {
 public:
  ActivityLog& log;
  std::vector<TaskListener*> listeners;
  std::vector<std::unique_ptr<Task>> tasks;
  TaskBoard(ActivityLog& l, std::vector<TaskListener*> ls) : log(l), listeners(std::move(ls)) {}

  std::string create(const std::string& id, const std::string& title, const std::string& creator, const std::string& priority, long long due, bool dueWhole, const std::vector<std::string>& deps) {
    for (auto& x : tasks) if (x->id == id) odyssey::refuse("Duplicate task " + id);
    if (!dueWhole || due < 0) odyssey::refuse("Due day must be a whole number");
    // Dependencies must already exist, so a cycle can never be created.
    std::vector<Task*> depTasks;
    for (const std::string& d : deps) depTasks.push_back(&task(d));
    tasks.push_back(std::make_unique<Task>(id, title, creator, priority, due, depTasks));
    Task& t = *tasks.back();
    emit(t, "created by " + creator);
    return id + ": " + title + " (" + priority + ", due " + to_string(due) + ")" + (!deps.empty() ? " after " + join(deps, ", ") : "");
  }

  std::string assign(const std::string& id, const std::string& to, const std::string& by) {
    Task& t = task(id);
    if (by != t.creator) return "refused: only " + t.creator + " can assign " + id;
    t.assigned = true;
    t.assignee = to;
    emit(t, by + ": assigned to " + to);
    return id + " assigned to " + to;
  }

  std::string move(const std::string& id, const std::string& to, const std::string& by) {
    if (movesFrom(to) == nullptr) odyssey::refuse("Unknown status " + to);
    Task& t = task(id);
    if (!t.canBeChangedBy(by)) return "refused: " + by + " cannot change " + id;
    const std::vector<std::string>& legal = *movesFrom(t.status);
    if (std::find(legal.begin(), legal.end(), to) == legal.end()) return "refused: " + id + " cannot go from " + t.status + " to " + to;
    if (t.status == "in-review" && to == "done" && !t.canBeChangedBy(by)) return "refused: only " + t.creator + " can approve " + id;
    Task* blocker = t.waitingFor();
    if (to == "in-progress" && blocker != nullptr) return "refused: " + id + " waits for " + blocker->id;
    std::string from = t.status;
    t.status = to;
    emit(t, by + ": " + from + " → " + to);
    std::vector<std::string> parts{id + ": " + from + " → " + to};
    if (to == "done") {
      for (auto& x : tasks) {
        if (x->status == "todo" && std::find(x->dependsOn.begin(), x->dependsOn.end(), &t) != x->dependsOn.end() && x->waitingFor() == nullptr) parts.push_back(x->id + " unblocked");
      }
    }
    return join(parts, " | ");
  }

  // assignee and status may be null, meaning "any".
  std::string list(const std::string* assignee, const std::string* status, const TaskOrder& order) {
    std::vector<Task*> hits;
    for (auto& x : tasks) {
      if ((assignee == nullptr || (x->assigned && x->assignee == *assignee)) && (status == nullptr || x->status == *status)) hits.push_back(x.get());
    }
    if (hits.empty()) return "no tasks";
    std::stable_sort(hits.begin(), hits.end(), [&order](const Task* a, const Task* b) { return order.compare(*a, *b) < 0; });
    std::vector<std::string> parts;
    for (Task* x : hits) parts.push_back(x->summary());
    return join(parts, ", ");
  }

  std::string overdue(long long day) {
    std::vector<Task*> late;
    for (auto& x : tasks) if (x->status != "done" && x->due < day) late.push_back(x.get());
    ByDue byDue;
    std::stable_sort(late.begin(), late.end(), [&byDue](const Task* a, const Task* b) { return byDue.compare(*a, *b) < 0; });
    if (late.empty()) return "nothing overdue on day " + to_string(day);
    std::vector<std::string> parts;
    for (Task* x : late) parts.push_back(x->id + " (due " + to_string(x->due) + ")");
    return "overdue on day " + to_string(day) + ": " + join(parts, ", ");
  }

  std::string history(const std::string& id) {
    Task& t = task(id);
    return id + ": " + join(log.of(t), "; ");
  }

  void emit(const Task& t, const std::string& entry) {
    for (TaskListener* l : listeners) l->onChange(t, entry);
  }
  Task& task(const std::string& id) {
    for (auto& y : tasks) if (y->id == id) return *y;
    odyssey::refuse("Unknown task " + id);
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  ActivityLog log;
  TaskBoard board(log, {&log});
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "create") out.push_back(board.create(o.str("id"), o.str("title"), o.str("creator"), o.str("priority"), o.num("due"), o.isWhole("due"), o.strings("dependsOn")));
    else if (o.op == "assign") out.push_back(board.assign(o.str("task"), o.str("to"), o.str("by")));
    else if (o.op == "move") out.push_back(board.move(o.str("task"), o.str("to"), o.str("by")));
    else if (o.op == "list") {
      std::string assignee = o.has("assignee") ? o.str("assignee") : "";
      std::string status = o.has("status") ? o.str("status") : "";
      bool byDue = o.has("sort") && o.str("sort") == "due";
      ByDue due;
      ByPriority priority;
      const TaskOrder& order = byDue ? static_cast<const TaskOrder&>(due) : static_cast<const TaskOrder&>(priority);
      out.push_back(board.list(o.has("assignee") ? &assignee : nullptr, o.has("status") ? &status : nullptr, order));
    } else if (o.op == "overdue") out.push_back(board.overdue(o.num("day")));
    else if (o.op == "history") out.push_back(board.history(o.str("task")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
