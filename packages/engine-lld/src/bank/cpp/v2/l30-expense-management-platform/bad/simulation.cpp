// Planted bug: MealPerDay adds up every meal in the report as if they were all on one day.
// Expense Management Platform (lld-30): the reference design in C++.
#include <algorithm>
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

const std::vector<std::string> CATEGORIES = {"meal", "travel", "lodging", "gift"};

std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t k = 0; k < parts.size(); k++) out += (k ? sep : "") + parts[k];
  return out;
}

struct Employee {
  std::string id;
  const Employee* manager;
  std::string describe() const { return manager == nullptr ? id + " has no manager" : id + " reports to " + manager->id; }
};

struct LineItem {
  std::string category;
  long long amount;
  bool receipt;
  long long day = 1;
  bool lacksReceipt(long long from) const { return !receipt && amount >= from; }
};

struct ExpenseReport {
  std::string state = "draft";
  std::vector<LineItem> items;
  std::vector<std::string> route;
  std::string id;
  const Employee* employee;
  ExpenseReport(std::string i, const Employee* e) : id(std::move(i)), employee(e) {}
  long long total() const {
    long long s = 0;
    for (const auto& i : items) s += i.amount;
    return s;
  }
  // The next approver, if any.
  std::optional<std::string> waitingFor() const {
    if (route.empty()) return std::nullopt;
    return route[0];
  }
};

// One expense policy: the violation for an item, if any.
class PolicyRule {
 public:
  virtual ~PolicyRule() = default;
  virtual std::optional<std::string> violation(const LineItem& item) const = 0;
};

class CategoryLimit : public PolicyRule {
 public:
  CategoryLimit(std::string c, long long l) : category(std::move(c)), limit(l) {}
  std::optional<std::string> violation(const LineItem& item) const override {
    if (item.category == category && item.amount > limit) return item.category + " " + to_string(item.amount) + " over limit " + to_string(limit);
    return std::nullopt;
  }

 private:
  std::string category;
  long long limit;
};

class ReceiptRequired : public PolicyRule {
 public:
  explicit ReceiptRequired(long long f) : from(f) {}
  std::optional<std::string> violation(const LineItem& item) const override {
    if (item.lacksReceipt(from)) return item.category + " " + to_string(item.amount) + " needs a receipt";
    return std::nullopt;
  }

 private:
  long long from;
};

class NotReimbursable : public PolicyRule {
 public:
  explicit NotReimbursable(std::string c) : category(std::move(c)) {}
  std::optional<std::string> violation(const LineItem& item) const override {
    if (item.category == category) return item.category + " is not reimbursable";
    return std::nullopt;
  }

 private:
  std::string category;
};

// Chain of Responsibility that builds the approval route: each link adds its approver if it applies.
class ApprovalStep {
 public:
  virtual ~ApprovalStep() = default;
  ApprovalStep* then(std::unique_ptr<ApprovalStep> n) {
    next = std::move(n);
    return next.get();
  }
  std::vector<std::string> route(const ExpenseReport& r) const {
    std::vector<std::string> out;
    std::optional<std::string> mine = approver(r);
    if (mine) out.push_back(*mine);
    if (next) for (const auto& a : next->route(r)) out.push_back(a);
    return out;
  }

 protected:
  virtual std::optional<std::string> approver(const ExpenseReport& r) const = 0;

 private:
  std::unique_ptr<ApprovalStep> next;
};

class ManagerApproval : public ApprovalStep {
 protected:
  std::optional<std::string> approver(const ExpenseReport& r) const override {
    if (r.employee->manager == nullptr) return std::nullopt;
    return r.employee->manager->id;
  }
};

class FinanceApproval : public ApprovalStep {
 protected:
  std::optional<std::string> approver(const ExpenseReport& r) const override {
    if (r.total() > 5000) return std::string("finance");
    return std::nullopt;
  }
};

class CfoApproval : public ApprovalStep {
 protected:
  std::optional<std::string> approver(const ExpenseReport& r) const override {
    if (r.total() > 20000) return std::string("cfo");
    return std::nullopt;
  }
};

// A policy over a whole report (not one item): its violations, in order.
class ReportRule {
 public:
  virtual ~ReportRule() = default;
  virtual std::vector<std::string> violations(const ExpenseReport& report) const = 0;
};

// A report-level rule: the meals of one day together may not exceed the limit.
class MealPerDay : public ReportRule {
 public:
  explicit MealPerDay(long long limit) : limit(limit) {}
  std::vector<std::string> violations(const ExpenseReport& report) const override {
    std::map<long long, long long> byDay;
    for (const auto& i : report.items)
      if (i.category == "meal") byDay[1] = (byDay.count(i.day) ? byDay[i.day] : 0) + i.amount;
    std::vector<std::string> out;
    for (const auto& [day, sum] : byDay)
      if (sum > limit) out.push_back("meal " + std::to_string(sum) + " over limit " + std::to_string(limit));
    return out;
  }

 private:
  long long limit;
};

class ExpenseService {
 public:
  ExpenseService(std::vector<std::unique_ptr<PolicyRule>> r, std::vector<std::unique_ptr<ReportRule>> rr) : rules(std::move(r)), reportRules(std::move(rr)) {
    chain.then(std::make_unique<FinanceApproval>())->then(std::make_unique<CfoApproval>());
  }

  std::string addEmployee(const std::string& id, const std::optional<std::string>& managerId) {
    if (employees.count(id)) odyssey::refuse("Duplicate employee " + id);
    const Employee* manager = managerId ? &employee(*managerId) : nullptr;
    employees[id] = std::make_unique<Employee>(Employee{id, manager});
    return employees[id]->describe();
  }

  std::string newReport(const std::string& id, const std::string& employeeId) {
    for (const auto& r : reports) if (r->id == id) odyssey::refuse("Duplicate report " + id);
    reports.push_back(std::make_unique<ExpenseReport>(id, &employee(employeeId)));
    return id + " draft for " + employeeId;
  }

  std::string addItem(const std::string& id, const std::string& category, long long amount, bool whole, bool receipt, long long day) {
    if (std::find(CATEGORIES.begin(), CATEGORIES.end(), category) == CATEGORIES.end()) odyssey::refuse("Unknown category " + category);
    if (!whole || amount < 1) odyssey::refuse("Amount must be a positive whole number");
    ExpenseReport& r = report(id);
    if (r.state != "draft") return "refused: " + id + " is " + r.state + "; only drafts can change";
    r.items.push_back(LineItem{category, amount, receipt, day});
    return id + ": " + category + " " + to_string(amount) + " " + (receipt ? "with" : "without") + " receipt \xE2\x80\x94 total " + to_string(r.total());
  }

  std::string submit(const std::string& id) {
    ExpenseReport& r = report(id);
    if (r.state != "draft") return "refused: " + id + " is " + r.state;
    if (r.items.empty()) return "refused: " + id + " has no items";
    std::vector<std::string> problems;
    for (const auto& rule : reportRules)
      for (const auto& v : rule->violations(r)) problems.push_back(v);
    for (const auto& i : r.items)
      for (const auto& rule : rules) {
        std::optional<std::string> v = rule->violation(i);
        if (v) problems.push_back(*v);
      }
    if (!problems.empty()) return "refused: " + id + " \xE2\x80\x94 " + join(problems, "; ");
    // Nobody approves their own expenses.
    std::vector<std::string> route;
    for (const auto& a : chain.route(r)) if (a != r.employee->id) route.push_back(a);
    r.route = route;
    r.state = route.empty() ? "approved" : "submitted";
    std::string text = route.empty() ? "none \xE2\x80\x94 approved" : join(route, " \xE2\x86\x92 ");
    return id + " submitted (total " + to_string(r.total()) + "); approvals: " + text;
  }

  std::string approve(const std::string& id, const std::string& by) {
    ExpenseReport& r = report(id);
    if (r.state != "submitted") return "refused: " + id + " is " + r.state;
    if (r.waitingFor() != by) return "refused: " + id + " is waiting for " + r.waitingFor().value_or("?") + ", not " + by;
    r.route.erase(r.route.begin());
    if (r.route.empty()) {
      r.state = "approved";
      return id + " approved by " + by + "; fully approved";
    }
    return id + " approved by " + by + "; next " + r.waitingFor().value_or("?");
  }

  std::string reject(const std::string& id, const std::string& by, const std::string& reason) {
    ExpenseReport& r = report(id);
    if (r.state != "submitted") return "refused: " + id + " is " + r.state;
    if (r.waitingFor() != by) return "refused: " + id + " is waiting for " + r.waitingFor().value_or("?") + ", not " + by;
    // Back to draft: the employee fixes it and the whole route starts again.
    r.state = "draft";
    r.route.clear();
    return id + " returned to " + r.employee->id + " by " + by + ": " + reason;
  }

  std::string reimburse() {
    std::vector<ExpenseReport*> due;
    for (const auto& r : reports) if (r->state == "approved") due.push_back(r.get());
    if (due.empty()) return "nothing to reimburse";
    // Employees in the order they first appear.
    std::vector<std::pair<std::string, std::vector<ExpenseReport*>>> byEmployee;
    for (ExpenseReport* r : due) {
      r->state = "paid";
      auto it = std::find_if(byEmployee.begin(), byEmployee.end(), [&](const auto& e) { return e.first == r->employee->id; });
      if (it == byEmployee.end()) byEmployee.push_back({r->employee->id, {r}});
      else it->second.push_back(r);
    }
    std::vector<std::string> parts;
    for (const auto& e : byEmployee) {
      long long sum = 0;
      std::vector<std::string> ids;
      for (ExpenseReport* r : e.second) {
        sum += r->total();
        ids.push_back(r->id);
      }
      parts.push_back("paid " + e.first + " " + to_string(sum) + " (" + join(ids, ", ") + ")");
    }
    return join(parts, "; ");
  }

 private:
  std::map<std::string, std::unique_ptr<Employee>> employees;
  std::vector<std::unique_ptr<ExpenseReport>> reports;
  ManagerApproval chain;
  std::vector<std::unique_ptr<PolicyRule>> rules;
  std::vector<std::unique_ptr<ReportRule>> reportRules;

  const Employee& employee(const std::string& id) {
    auto it = employees.find(id);
    if (it == employees.end()) odyssey::refuse("Unknown employee " + id);
    return *it->second;
  }
  ExpenseReport& report(const std::string& id) {
    for (const auto& r : reports) if (r->id == id) return *r;
    odyssey::refuse("Unknown report " + id);
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  std::vector<std::unique_ptr<PolicyRule>> rules;
  rules.push_back(std::make_unique<CategoryLimit>("lodging", 5000));
  rules.push_back(std::make_unique<ReceiptRequired>(500));
  rules.push_back(std::make_unique<NotReimbursable>("gift"));
  std::vector<std::unique_ptr<ReportRule>> reportRules;
  reportRules.push_back(std::make_unique<MealPerDay>(1000));
  ExpenseService svc(std::move(rules), std::move(reportRules));
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "employee") {
      std::optional<std::string> manager;
      if (o.has("manager")) manager = o.str("manager");
      out.push_back(svc.addEmployee(o.str("id"), manager));
    } else if (o.op == "report") out.push_back(svc.newReport(o.str("id"), o.str("employee")));
    else if (o.op == "item") out.push_back(svc.addItem(o.str("report"), o.str("category"), o.num("amount"), o.isWhole("amount"), o.boolean("receipt"), o.has("day") ? o.num("day") : 1));
    else if (o.op == "submit") out.push_back(svc.submit(o.str("report")));
    else if (o.op == "approve") out.push_back(svc.approve(o.str("report"), o.str("by")));
    else if (o.op == "reject") out.push_back(svc.reject(o.str("report"), o.str("by"), o.str("reason")));
    else if (o.op == "reimburse") out.push_back(svc.reimburse());
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
