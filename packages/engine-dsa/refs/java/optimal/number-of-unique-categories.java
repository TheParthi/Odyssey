import java.util.*;

class Solution {
    public int solve(int[] categories) {
        List<Integer> reps = new ArrayList<>();
        for (int i = 0; i < categories.length; i++) {
            boolean found = false;
            for (int r : reps) {
                if (categories[i] == categories[r]) {
                    found = true;
                    break;
                }
            }
            if (!found) reps.add(i);
        }
        return reps.size();
    }
}
