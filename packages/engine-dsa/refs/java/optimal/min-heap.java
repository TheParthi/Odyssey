import java.util.*;

class Solution {
    public int[] solve(Op[] ops) {
        int[] heap = new int[ops.length + 1];
        int n = 0;
        List<Integer> out = new ArrayList<>();
        for (Op op : ops) {
            if (op.type.equals("push")) {
                heap[n] = op.value;
                int i = n++;
                while (i > 0 && heap[(i - 1) / 2] > heap[i]) {
                    int p = (i - 1) / 2;
                    int t = heap[p]; heap[p] = heap[i]; heap[i] = t;
                    i = p;
                }
            } else if (n == 0) {
                out.add(-1);
            } else {
                out.add(heap[0]);
                heap[0] = heap[--n];
                int i = 0;
                while (true) {
                    int l = 2 * i + 1, r = 2 * i + 2, m = i;
                    if (l < n && heap[l] < heap[m]) m = l;
                    if (r < n && heap[r] < heap[m]) m = r;
                    if (m == i) break;
                    int t = heap[m]; heap[m] = heap[i]; heap[i] = t;
                    i = m;
                }
            }
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
