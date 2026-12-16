class Solution {
    queue<int> q;

public:
    Solution() {
    }

    void push(int x) {
        q.push(x);
        for (size_t k = 1; k < q.size(); k++) {
            q.push(q.front());
            q.pop();
        }
    }

    int top() {
        return q.empty() ? -1 : q.front();
    }

    int pop() {
        if (q.empty()) return -1;
        int v = q.front();
        q.pop();
        return v;
    }

    int size() {
        return q.size();
    }

    bool isEmpty() {
        return q.empty();
    }
};
