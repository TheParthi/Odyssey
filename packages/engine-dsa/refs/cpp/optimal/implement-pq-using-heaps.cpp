class Solution {
    vector<int> h;
public:
    Solution() {
    }

    void push(int a1) {
        h.push_back(a1);
        int i = h.size() - 1;
        while (i > 0 && h[(i - 1) / 2] < h[i]) {
            int p = (i - 1) / 2;
            swap(h[i], h[p]);
            i = p;
        }
    }

    int top() {
        return h[0];
    }

    void pop() {
        h[0] = h.back();
        h.pop_back();
        int j = 0;
        while (2 * j + 1 < (int)h.size()) {
            int c = 2 * j + 1;
            if (c + 1 < (int)h.size() && h[c + 1] > h[c]) c++;
            if (h[j] >= h[c]) break;
            swap(h[j], h[c]);
            j = c;
        }
    }

    bool empty() {
        return h.empty();
    }
};
