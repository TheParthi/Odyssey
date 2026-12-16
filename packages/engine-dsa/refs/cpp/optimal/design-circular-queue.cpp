class Solution {
    int cap;
    vector<int> slots;
    int head = 0, count = 0;
public:
    Solution(int k) : cap(k), slots(k, 0) {
    }

    bool enqueue(int a1) {
        if (count == cap) return false;
        slots[(head + count) % cap] = a1;
        count++;
        return true;
    }

    bool full() {
        return count == cap;
    }

    int rear() {
        if (count == 0) return -1;
        return slots[(head + count - 1) % cap];
    }

    bool dequeue() {
        if (count == 0) return false;
        head = (head + 1) % cap;
        count--;
        return true;
    }

    int front() {
        if (count == 0) return -1;
        return slots[head];
    }

    bool empty() {
        return count == 0;
    }
};
