class Solution {
    public String solve(int marks) {
        int[][] ranges = {{90, 100}, {75, 89}, {60, 74}, {40, 59}};
        String[] letters = {"A", "B", "C", "D"};
        for (int i = 0; i < ranges.length; i++)
            if (marks >= ranges[i][0] && marks <= ranges[i][1]) return letters[i];
        return "F";
    }
}
