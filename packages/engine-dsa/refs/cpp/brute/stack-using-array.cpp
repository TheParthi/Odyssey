class Solution {
    vector<int> a;
public:
    Solution() {
    }

    void push(int x) {
        vector<int> b(a);
        b.push_back(x);
        a = b;
    }

    int top() {
        return a.empty() ? -1 : a.back();
    }

    int pop() {
        if (a.empty()) return -1;
        int v = a.back();
        a = vector<int>(a.begin(), a.end() - 1);
        return v;
    }

    int size() {
        return (int)a.size();
    }

    bool isEmpty() {
        return a.empty();
    }
};
