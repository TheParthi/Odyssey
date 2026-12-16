import java.util.*;

class Solution {
    public int solve(int[][] students) {
        int best = 0;
        for (int i = 0; i < students.length; i++) {
            int bench = students[i][1];
            List<Integer> seen = new ArrayList<>();
            for (int j = 0; j < students.length; j++) {
                if (students[j][1] == bench && !seen.contains(students[j][0])) {
                    seen.add(students[j][0]);
                }
            }
            best = Math.max(best, seen.size());
        }
        return best;
    }
}
