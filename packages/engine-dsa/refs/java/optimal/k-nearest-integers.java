import java.util.*;

class Solution {
    public int[] solve(int[] arr, int k, int x) {
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> a[0] != b[0] ? Integer.compare(b[0], a[0]) : Integer.compare(b[1], a[1]));
        for (int v : arr) {
            heap.add(new int[] { Math.abs(v - x), v });
            if (heap.size() > k) heap.poll();
        }
        int[] out = new int[heap.size()];
        int i = 0;
        for (int[] e : heap) out[i++] = e[1];
        Arrays.sort(out);
        return out;
    }
}
