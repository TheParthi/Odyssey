import java.util.*;

class Solution {
    public int solve(int[] nums) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        long sum = 0;
        int moves = 0;
        for (int v : nums) {
            sum += v;
            if (v < 0) heap.add(v);
            if (sum < 0) { sum -= heap.poll(); moves++; }
        }
        return moves;
    }
}
