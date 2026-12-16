import java.util.*;

class Solution {
    public String solve(String[][] regions, String region1, String region2) {
        Map<String, String> parent = new HashMap<>();
        for (String[] row : regions) for (int k = 1; k < row.length; k++) parent.put(row[k], row[0]);
        Set<String> seen = new HashSet<>();
        for (String a = region1; a != null; a = parent.get(a)) seen.add(a);
        String b = region2;
        while (!seen.contains(b)) b = parent.get(b);
        return b;
    }
}
