import java.util.*;

class Solution {
    public double solve(int[] arr) {
        int n = arr.length, keep = n / 2 + 1;
        PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
        for (int v : arr) {
            if (heap.size() < keep) heap.add(v);
            else if (v < heap.peek()) { heap.poll(); heap.add(v); }
        }
        int a = heap.poll();
        if (n % 2 == 1) return a;
        return ((double) a + heap.peek()) / 2;
    }
}
