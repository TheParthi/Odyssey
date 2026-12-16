class Solution {
    vector<int> a;
    int cap, front = 0, count = 0;

public:
    Solution(int cap) : a(cap), cap(cap) {
    }

    void push(int x) {
        if (count < cap) {
            a[(front + count) % cap] = x;
            count++;
        }
    }

    int peek() {
        return count == 0 ? -1 : a[front];
    }

    int pop() {
        if (count == 0) return -1;
        int v = a[front];
        front = (front + 1) % cap;
        count--;
        return v;
    }

    int size() {
        return count;
    }

    bool isEmpty() {
        return count == 0;
    }
};
