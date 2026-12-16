class Solution {
    queue<int> q, q2;

    int take(bool keep) {
        if (q.empty()) return -1;
        while (q.size() > 1) { q2.push(q.front()); q.pop(); }
        int last = q.front();
        q.pop();
        if (keep) q2.push(last);
        swap(q, q2);
        return last;
    }
public:
    Solution() {
    }

    void push(int x) {
        q.push(x);
    }

    int top() {
        return take(true);
    }

    int pop() {
        return take(false);
    }

    int size() {
        return (int)q.size();
    }

    bool isEmpty() {
        return q.empty();
    }
};
