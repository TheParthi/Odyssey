class Solution {
    vector<int> a;
    int n = 0;
    int cap;
public:
    Solution(int cap) : a(max(cap, 0)), cap(cap) {
    }

    void push(int x) {
        if (n < cap) a[n++] = x;
    }

    int peek() {
        return n == 0 ? -1 : a[0];
    }

    int pop() {
        if (n == 0) return -1;
        int v = a[0];
        for (int i = 1; i < n; i++) a[i - 1] = a[i];
        n--;
        return v;
    }

    int size() {
        return n;
    }

    bool isEmpty() {
        return n == 0;
    }
};
