class Solution {
    vector<int> a;
    int topIndex = -1;

public:
    Solution() : a(16) {
    }

    void push(int x) {
        if (topIndex + 1 == (int)a.size()) a.resize(a.size() * 2);
        a[++topIndex] = x;
    }

    int top() {
        return topIndex < 0 ? -1 : a[topIndex];
    }

    int pop() {
        return topIndex < 0 ? -1 : a[topIndex--];
    }

    int size() {
        return topIndex + 1;
    }

    bool isEmpty() {
        return topIndex < 0;
    }
};
