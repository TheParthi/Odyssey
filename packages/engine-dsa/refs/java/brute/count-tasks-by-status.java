import java.util.*;

class Solution {
    public int solve(Task[] tasks, int target) {
        int[] tally = new int[3];
        for (int i = 0; i < tasks.length; i++) tally[tasks[i].status] += 1;
        return tally[target];
    }
}
