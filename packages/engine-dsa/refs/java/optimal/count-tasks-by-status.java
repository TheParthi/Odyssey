import java.util.*;

class Solution {
    public int solve(Task[] tasks, int target) {
        int count = 0;
        for (Task t : tasks) if (t.status == target) count++;
        return count;
    }
}
