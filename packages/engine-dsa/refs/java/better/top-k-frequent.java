import java.util.*;

class Solution {
    private void push(List<int[]> h, int[] x) {
        h.add(x);
        for (int i = h.size() - 1; i > 0 && h.get(i)[0] < h.get((i - 1) >> 1)[0]; i = (i - 1) >> 1) {
            Collections.swap(h, i, (i - 1) >> 1);
        }
    }

    private void pop(List<int[]> h) {
        int[] last = h.remove(h.size() - 1);
        if (h.isEmpty()) return;
        h.set(0, last);
        int i = 0;
        while (true) {
            int m = i;
            for (int c = 2 * i + 1; c <= 2 * i + 2; c++) if (c < h.size() && h.get(c)[0] < h.get(m)[0]) m = c;
            if (m == i) break;
            Collections.swap(h, i, m);
            i = m;
        }
    }

    public int[] solve(int[] nums, int k) {
        LinkedHashMap<Integer, Integer> count = new LinkedHashMap<>();
        for (int x : nums) count.merge(x, 1, Integer::sum);
        List<int[]> heap = new ArrayList<>();
        for (Map.Entry<Integer, Integer> e : count.entrySet()) {
            push(heap, new int[] { e.getValue(), e.getKey() });
            if (heap.size() > k) pop(heap);
        }
        List<Integer> res = new ArrayList<>();
        for (int[] e : heap) res.add(e[1]);
        res.sort((p, q) -> !count.get(q).equals(count.get(p)) ? Integer.compare(count.get(q), count.get(p)) : Integer.compare(p, q));
        int[] out = new int[res.size()];
        for (int i = 0; i < out.length; i++) out[i] = res.get(i);
        return out;
    }
}
