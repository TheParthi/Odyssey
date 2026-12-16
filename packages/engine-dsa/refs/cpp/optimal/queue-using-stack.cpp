class Solution {
    stack<int> in, out;

    void shift() {
        if (out.empty()) while (!in.empty()) { out.push(in.top()); in.pop(); }
    }

public:
    Solution() {
    }

    void push(int x) {
        in.push(x);
    }

    int peek() {
        shift();
        return out.empty() ? -1 : out.top();
    }

    int pop() {
        shift();
        if (out.empty()) return -1;
        int v = out.top();
        out.pop();
        return v;
    }

    int size() {
        return in.size() + out.size();
    }

    bool isEmpty() {
        return in.empty() && out.empty();
    }
};
