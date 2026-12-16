import java.util.*;

class Solution {
    public String solve(String[][] regions, String region1, String region2) {
        Map<String, String> parent = new HashMap<>();
        for (String[] row : regions) {
            for (int k = 1; k < row.length; k++) parent.put(row[k], row[0]);
        }
        String a = region1;
        String answer = "";
        while (answer.isEmpty()) {
            String b = region2;
            while (b != null && !b.equals(a)) b = parent.get(b);
            if (b != null && b.equals(a)) answer = a;
            a = parent.get(a);
        }
        return answer;
    }
}
