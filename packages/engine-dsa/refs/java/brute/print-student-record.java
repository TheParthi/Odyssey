import java.util.*;

class Solution {
    public String solve(int roll, String name) {
        Object[][] memory = { { roll, name } };
        int p = 0;
        int copyRoll = (Integer) memory[p][0];
        String copyName = (String) memory[p][1];
        List<String> lines = new ArrayList<>();
        lines.add(copyName);
        lines.add(String.valueOf(copyRoll));
        return String.join("\n", lines);
    }
}
