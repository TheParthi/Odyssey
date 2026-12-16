import java.util.*;

class Solution {
    public int solve(int[] heights, int drinks, int ropes) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        long spent = 0;
        for (int i = 0; i + 1 < heights.length; i++) {
            int climb = heights[i + 1] - heights[i];
            if (climb <= 0) continue;
            heap.add(climb);
            if (heap.size() > ropes) spent += heap.poll();
            if (spent > drinks) return i;
        }
        return heights.length - 1;
    }
}
