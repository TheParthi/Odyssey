class Solution {
    stack<int> s, help;
public:
    Solution() {
    }

    void push(int x) {
        while (!s.empty()) { help.push(s.top()); s.pop(); }
        s.push(x);
        while (!help.empty()) { s.push(help.top()); help.pop(); }
    }

    int peek() {
        return s.empty() ? -1 : s.top();
    }

    int pop() {
        if (s.empty()) return -1;
        int v = s.top();
        s.pop();
        return v;
    }

    int size() {
        return (int)s.size();
    }

    bool isEmpty() {
        return s.empty();
    }
};
