vector<int> solve(vector<Op>& ops) {
    vector<int> heap, out;
    for (auto& op : ops) {
        if (op.type == "push") {
            heap.push_back(*op.value);
            int i = heap.size() - 1;
            while (i > 0 && heap[(i - 1) / 2] > heap[i]) {
                int p = (i - 1) / 2;
                swap(heap[p], heap[i]);
                i = p;
            }
        } else if (heap.empty()) {
            out.push_back(-1);
        } else {
            out.push_back(heap[0]);
            heap[0] = heap.back();
            heap.pop_back();
            int n = heap.size(), i = 0;
            while (true) {
                int l = 2 * i + 1, r = 2 * i + 2, m = i;
                if (l < n && heap[l] < heap[m]) m = l;
                if (r < n && heap[r] < heap[m]) m = r;
                if (m == i) break;
                swap(heap[m], heap[i]);
                i = m;
            }
        }
    }
    return out;
}
