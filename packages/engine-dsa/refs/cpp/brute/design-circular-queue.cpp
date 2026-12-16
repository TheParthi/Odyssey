class Solution {
    int cap;
    vector<int> items;

public:
    Solution(int k) : cap(k) {
    }

    bool enqueue(int a1) {
        if ((int)items.size() == cap) return false;
        items.push_back(a1);
        return true;
    }

    bool full() {
        return (int)items.size() == cap;
    }

    int rear() {
        if (items.empty()) return -1;
        return items.back();
    }

    bool dequeue() {
        if (items.empty()) return false;
        for (size_t i = 0; i + 1 < items.size(); i++) items[i] = items[i + 1];
        items.pop_back();
        return true;
    }

    int front() {
        if (items.empty()) return -1;
        return items[0];
    }

    bool empty() {
        return items.empty();
    }
};
