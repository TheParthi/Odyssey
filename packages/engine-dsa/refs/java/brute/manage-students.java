class Solution {
    public Result[] solve(int[] roll, String[] names) {
        int n = roll.length;
        Result[] students = new Result[n];
        for (int i = 0; i < n; i++) students[i] = new Result("", 0);
        for (int i = 0; i < n; i++) students[i].roll = roll[i];
        for (int i = 0; i < n; i++) students[i].name = names[i];
        return students;
    }
}
