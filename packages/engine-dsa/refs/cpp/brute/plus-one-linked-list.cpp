struct BruteNode3 {
    int val;
    BruteNode3* next;
    BruteNode3(int v, BruteNode3* n) : val(v), next(n) {}
};

vector<int> solve(vector<int>& values) {
    BruteNode3* head = nullptr;
    for (int i = (int) values.size() - 1; i >= 0; i--) head = new BruteNode3(values[i], head);
    vector<int> digits;
    for (BruteNode3* cur = head; cur != nullptr; cur = cur->next) digits.push_back(cur->val);
    int k = (int) digits.size() - 1;
    while (k >= 0 && digits[k] == 9) {
        digits[k] = 0;
        k--;
    }
    if (k < 0) digits.insert(digits.begin(), 1);
    else digits[k] += 1;
    BruteNode3* out = nullptr;
    for (int j = (int) digits.size() - 1; j >= 0; j--) out = new BruteNode3(digits[j], out);
    vector<int> res;
    for (BruteNode3* p = out; p != nullptr; p = p->next) res.push_back(p->val);
    return res;
}
