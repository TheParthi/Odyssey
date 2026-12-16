class Solution {
    int size, head = 0, count;
    vector<int> ring;
    vector<bool> used;
public:
    Solution(int max) : size(max), count(max), ring(max), used(max, false) {
        for (int n = 0; n < max; n++) ring[n] = n;
    }

    int get() {
        if (count == 0) return -1;
        int num = ring[head];
        head = (head + 1) % size;
        count--;
        used[num] = true;
        return num;
    }

    void release(int a1) {
        if (used[a1]) {
            used[a1] = false;
            ring[(head + count) % size] = a1;
            count++;
        }
    }

    bool check(int a1) {
        return !used[a1];
    }
};
