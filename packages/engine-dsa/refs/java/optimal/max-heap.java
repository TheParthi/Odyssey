import java.util.*;

class Solution {
    public int[] solve(Op[] ops) {
        int[] heap = new int[ops.length];
        int size = 0;
        List<Integer> out = new ArrayList<>();
        for (Op op : ops) {
            if (op.type.equals("push")) {
                heap[size] = op.value;
                int i = size++;
                while (i > 0 && heap[(i - 1) / 2] < heap[i]) {
                    int p = (i - 1) / 2;
                    int t = heap[p]; heap[p] = heap[i]; heap[i] = t;
                    i = p;
                }
            } else if (size == 0) {
                out.add(-1);
            } else {
                out.add(heap[0]);
                heap[0] = heap[--size];
                int i = 0;
                while (true) {
                    int l = 2 * i + 1, r = 2 * i + 2, m = i;
                    if (l < size && heap[l] > heap[m]) m = l;
                    if (r < size && heap[r] > heap[m]) m = r;
                    if (m == i) break;
                    int t = heap[m]; heap[m] = heap[i]; heap[i] = t;
                    i = m;
                }
            }
        }
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
