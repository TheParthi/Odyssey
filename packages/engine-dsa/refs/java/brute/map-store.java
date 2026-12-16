import java.util.*;

class Solution {
    public int[][] solve(int[] roll, int[] marks) {
        List<int[]> table = new ArrayList<>();
        for (int i = 0; i < roll.length; i++) {
            int j = table.size();
            while (j > 0 && table.get(j - 1)[0] > roll[i]) j--;
            table.add(j, new int[] { roll[i], marks[i] });
        }
        return table.toArray(new int[0][]);
    }
}
