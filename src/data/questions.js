export const QUESTIONS = [
  {
    questionId: 'q1',
    number: 1,
    title: 'Second Largest Distinct Element',
    shortTitle: 'Second Largest',
    category: 'Arrays • Distinct Logic',
    difficulty: 'Easy',
    description:
      'Given a list of positive integers, find the second-largest distinct element.\n\n' +
      'If there is no second-largest distinct element, return -1.\n\n' +
      '1. All elements are positive integers.\n' +
      '2. Duplicate elements must not be counted as separate distinct values.\n' +
      '3. Return the second-largest distinct element.\n' +
      '4. If the list contains fewer than two distinct elements, return -1.\n' +
      '5. Return the result. Do not print it.',
    inputDescription: 'nums (list[int]): List of positive integers.',
    returnDescription:
      'int: The second-largest distinct integer, or -1 if fewer than two distinct elements exist.',
    constraints: [
      '1 <= len(nums) <= 10000',
      '1 <= nums[i] <= 10^9',
      'Return an integer',
    ],
    functionName: 'second_largest',
    functionSignature: 'def second_largest(nums: list[int]) -> int:',
    starterBody: '    # Write your solution here\n    pass',
    comparisonMode: 'exact',
    sampleTestCases: [
      {
        id: 's1',
        input: 'nums = [10, 5, 8, 10, 3]',
        args: [[10, 5, 8, 10, 3]],
        expected: 8,
        explanation: 'Distinct values sorted descending are [10, 8, 5, 3]; second largest is 8.',
      },
      {
        id: 's2',
        input: 'nums = [7, 7, 7]',
        args: [[7, 7, 7]],
        expected: -1,
        explanation: 'Only one distinct value (7) exists, so return -1.',
      },
      {
        id: 's3',
        input: 'nums = [2, 9, 5, 9, 7]',
        args: [[2, 9, 5, 9, 7]],
        expected: 7,
        explanation: 'Distinct values are 9, 7, 5, 2; second largest is 7.',
      },
    ],
    submissionTestCases: [
      // Visible 1-3
      { input: 'nums = [10, 5, 8, 10, 3]', args: [[10, 5, 8, 10, 3]], expected: 8 },
      { input: 'nums = [7, 7, 7]', args: [[7, 7, 7]], expected: -1 },
      { input: 'nums = [2, 9, 5, 9, 7]', args: [[2, 9, 5, 9, 7]], expected: 7 },
      // Hidden 4-25
      { input: 'nums = [42]', args: [[42]], expected: -1 },
      { input: 'nums = [1]', args: [[1]], expected: -1 },
      { input: 'nums = [5, 5]', args: [[5, 5]], expected: -1 },
      { input: 'nums = [1, 2]', args: [[1, 2]], expected: 1 },
      { input: 'nums = [2, 1]', args: [[2, 1]], expected: 1 },
      { input: 'nums = [100, 100, 99]', args: [[100, 100, 99]], expected: 99 },
      { input: 'nums = [100, 99, 99, 50]', args: [[100, 99, 99, 50]], expected: 99 },
      { input: 'nums = [1, 2, 3, 4, 5]', args: [[1, 2, 3, 4, 5]], expected: 4 },
      { input: 'nums = [50, 40, 30, 20, 10]', args: [[50, 40, 30, 20, 10]], expected: 40 },
      { input: 'nums = [12, 35, 1, 10, 34, 1]', args: [[12, 35, 1, 10, 34, 1]], expected: 34 },
      { input: 'nums = [8, 8, 8, 4, 4, 4]', args: [[8, 8, 8, 4, 4, 4]], expected: 4 },
      { input: 'nums = [3, 3, 9, 9, 9]', args: [[3, 3, 9, 9, 9]], expected: 3 },
      { input: 'nums = [1000000000, 999999999, 1000000000]', args: [[1000000000, 999999999, 1000000000]], expected: 999999999 },
      { input: 'nums = [500000000, 500000000, 500000000]', args: [[500000000, 500000000, 500000000]], expected: -1 },
      { input: 'nums = [14, 28, 7, 21, 28, 14]', args: [[14, 28, 7, 21, 28, 14]], expected: 21 },
      { input: 'nums = [9, 1, 8, 2, 7, 3, 6, 4, 5]', args: [[9, 1, 8, 2, 7, 3, 6, 4, 5]], expected: 8 },
      { input: 'nums = [11, 22, 33, 33, 22, 11]', args: [[11, 22, 33, 33, 22, 11]], expected: 22 },
      { input: 'nums = [2, 2, 2, 2, 3]', args: [[2, 2, 2, 2, 3]], expected: 2 },
      { input: 'nums = [999, 1, 1, 1, 998]', args: [[999, 1, 1, 1, 998]], expected: 998 },
      {
        input: 'nums = list(range(1, 501))',
        args: [Array.from({ length: 500 }, (_, i) => i + 1)],
        expected: 499,
      },
      {
        input: 'nums = list(range(500, 0, -1)) + [500, 499]',
        args: [[...Array.from({ length: 500 }, (_, i) => 500 - i), 500, 499]],
        expected: 499,
      },
      {
        input: 'nums = [100000000] * 250 + [99999999] * 250',
        args: [[...Array(250).fill(100000000), ...Array(250).fill(99999999)]],
        expected: 99999999,
      },
    ],
  },
  {
    questionId: 'q2',
    number: 2,
    title: 'Move Zeroes',
    shortTitle: 'Move Zeroes',
    category: 'Arrays • Two Pointers',
    difficulty: 'Easy',
    description:
      'Given a list of integers, move all zeroes to the end while maintaining the relative order of all non-zero elements.\n\n' +
      '1. Preserve the original order of non-zero elements.\n' +
      '2. Move every zero to the end.\n' +
      '3. Do not remove any elements.\n' +
      '4. The output must contain the same elements as the input.\n' +
      '5. Return the resulting list.\n' +
      '6. Do not print the result.',
    inputDescription: 'nums (list[int]): List of integers (may include zeroes, negatives, positives).',
    returnDescription:
      'list[int]: List with all zeroes moved to the end and non-zero relative order preserved.',
    constraints: [
      '1 <= len(nums) <= 10000',
      '-10^9 <= nums[i] <= 10^9',
      'Return a list of integers',
    ],
    functionName: 'move_zeroes',
    functionSignature: 'def move_zeroes(nums: list[int]) -> list[int]:',
    starterBody: '    # Write your solution here\n    pass',
    comparisonMode: 'exact',
    sampleTestCases: [
      {
        id: 's1',
        input: 'nums = [0, 1, 0, 3, 12]',
        args: [[0, 1, 0, 3, 12]],
        expected: [1, 3, 12, 0, 0],
        explanation: 'Non-zero elements [1, 3, 12] keep order; two zeroes move to the end.',
      },
      {
        id: 's2',
        input: 'nums = [0, 0, 0]',
        args: [[0, 0, 0]],
        expected: [0, 0, 0],
        explanation: 'All elements are zero.',
      },
      {
        id: 's3',
        input: 'nums = [1, 2, 3]',
        args: [[1, 2, 3]],
        expected: [1, 2, 3],
        explanation: 'No zeroes present; order remains unchanged.',
      },
    ],
    submissionTestCases: [
      // Visible 1-3
      { input: 'nums = [0, 1, 0, 3, 12]', args: [[0, 1, 0, 3, 12]], expected: [1, 3, 12, 0, 0] },
      { input: 'nums = [0, 0, 0]', args: [[0, 0, 0]], expected: [0, 0, 0] },
      { input: 'nums = [1, 2, 3]', args: [[1, 2, 3]], expected: [1, 2, 3] },
      // Hidden 4-25
      { input: 'nums = [0]', args: [[0]], expected: [0] },
      { input: 'nums = [5]', args: [[5]], expected: [5] },
      { input: 'nums = [-7]', args: [[-7]], expected: [-7] },
      { input: 'nums = [0, 5]', args: [[0, 5]], expected: [5, 0] },
      { input: 'nums = [5, 0]', args: [[5, 0]], expected: [5, 0] },
      { input: 'nums = [0, 0, 1, 2]', args: [[0, 0, 1, 2]], expected: [1, 2, 0, 0] },
      { input: 'nums = [1, 2, 0, 0]', args: [[1, 2, 0, 0]], expected: [1, 2, 0, 0] },
      { input: 'nums = [0, 1, 0, 2, 0, 3, 0]', args: [[0, 1, 0, 2, 0, 3, 0]], expected: [1, 2, 3, 0, 0, 0, 0] },
      { input: 'nums = [1, 0, 2, 0, 3, 0, 4]', args: [[1, 0, 2, 0, 3, 0, 4]], expected: [1, 2, 3, 4, 0, 0, 0] },
      { input: 'nums = [0, -1, 0, -3, 5, 0, -2]', args: [[0, -1, 0, -3, 5, 0, -2]], expected: [-1, -3, 5, -2, 0, 0, 0] },
      { input: 'nums = [-5, -4, -3]', args: [[-5, -4, -3]], expected: [-5, -4, -3] },
      { input: 'nums = [4, 0, 0, 0, 9, 0, 0, 2]', args: [[4, 0, 0, 0, 9, 0, 0, 2]], expected: [4, 9, 2, 0, 0, 0, 0, 0] },
      { input: 'nums = [0, 0, 0, 0, 1]', args: [[0, 0, 0, 0, 1]], expected: [1, 0, 0, 0, 0] },
      { input: 'nums = [10, 20, 0, 30, 0, 0, 40]', args: [[10, 20, 0, 30, 0, 0, 40]], expected: [10, 20, 30, 40, 0, 0, 0] },
      { input: 'nums = [9, 8, 7, 0, 6, 5]', args: [[9, 8, 7, 0, 6, 5]], expected: [9, 8, 7, 6, 5, 0] },
      { input: 'nums = [0, 0, 0, 0, 0, 0]', args: [[0, 0, 0, 0, 0, 0]], expected: [0, 0, 0, 0, 0, 0] },
      { input: 'nums = [100, 0, -100, 0, 200]', args: [[100, 0, -100, 0, 200]], expected: [100, -100, 200, 0, 0] },
      { input: 'nums = [7, 7, 0, 7, 0]', args: [[7, 7, 0, 7, 0]], expected: [7, 7, 7, 0, 0] },
      { input: 'nums = [0, 3, 0, 0, 3, 0, 1]', args: [[0, 3, 0, 0, 3, 0, 1]], expected: [3, 3, 1, 0, 0, 0, 0] },
      {
        input: 'nums = [0] * 200 + [1, 2, 3]',
        args: [[...Array(200).fill(0), 1, 2, 3]],
        expected: [1, 2, 3, ...Array(200).fill(0)],
      },
      {
        input: 'nums = [i if i % 2 == 0 else 0 for i in range(1, 201)]',
        args: [Array.from({ length: 200 }, (_, idx) => ((idx + 1) % 2 === 0 ? idx + 1 : 0))],
        expected: [
          ...Array.from({ length: 100 }, (_, idx) => (idx + 1) * 2),
          ...Array(100).fill(0),
        ],
      },
      {
        input: 'nums = [1] + [0] * 300 + [-1]',
        args: [[1, ...Array(300).fill(0), -1]],
        expected: [1, -1, ...Array(300).fill(0)],
      },
    ],
  },
  {
    questionId: 'q3',
    number: 3,
    title: 'Palindrome Number',
    shortTitle: 'Palindrome Number',
    category: 'Math • Conditionals',
    difficulty: 'Easy',
    description:
      'Given an integer, determine whether it is a palindrome.\n\n' +
      'A palindrome number reads the same from left to right and right to left.\n\n' +
      '1. Zero is a palindrome.\n' +
      '2. Negative numbers are not palindromes.\n' +
      '3. All single-digit non-negative integers are palindromes.\n' +
      '4. Return a boolean value (True or False).\n' +
      '5. Do not print the result.',
    inputDescription: 'num (int): Integer to check.',
    returnDescription: 'bool: True if num is a palindrome, False otherwise.',
    constraints: [
      '-10^12 <= num <= 10^12',
      'Return a boolean (True or False)',
    ],
    functionName: 'is_palindrome',
    functionSignature: 'def is_palindrome(num: int) -> bool:',
    starterBody: '    # Write your solution here\n    pass',
    comparisonMode: 'exact',
    sampleTestCases: [
      {
        id: 's1',
        input: 'num = 121',
        args: [121],
        expected: true,
        explanation: '121 reads as 121 from left to right and right to left.',
      },
      {
        id: 's2',
        input: 'num = 123',
        args: [123],
        expected: false,
        explanation: 'Reversed digits are 321, which does not equal 123.',
      },
      {
        id: 's3',
        input: 'num = -121',
        args: [-121],
        expected: false,
        explanation: 'Negative numbers are never palindromes.',
      },
    ],
    submissionTestCases: [
      // Visible 1-3
      { input: 'num = 121', args: [121], expected: true },
      { input: 'num = 123', args: [123], expected: false },
      { input: 'num = -121', args: [-121], expected: false },
      // Hidden 4-25
      { input: 'num = 0', args: [0], expected: true },
      { input: 'num = 7', args: [7], expected: true },
      { input: 'num = 9', args: [9], expected: true },
      { input: 'num = -1', args: [-1], expected: false },
      { input: 'num = -5', args: [-5], expected: false },
      { input: 'num = 11', args: [11], expected: true },
      { input: 'num = 88', args: [88], expected: true },
      { input: 'num = 12', args: [12], expected: false },
      { input: 'num = 10', args: [10], expected: false },
      { input: 'num = 100', args: [100], expected: false },
      { input: 'num = 1221', args: [1221], expected: true },
      { input: 'num = 12321', args: [12321], expected: true },
      { input: 'num = 123421', args: [123421], expected: false },
      { input: 'num = 1001', args: [1001], expected: true },
      { input: 'num = 1010', args: [1010], expected: false },
      { input: 'num = 99999', args: [99999], expected: true },
      { input: 'num = 4444', args: [4444], expected: true },
      { input: 'num = -1001', args: [-1001], expected: false },
      { input: 'num = 123454321', args: [123454321], expected: true },
      { input: 'num = 12345654321', args: [12345654321], expected: true },
      { input: 'num = 1234567890', args: [1234567890], expected: false },
      { input: 'num = 987654321234', args: [987654321234], expected: false },
    ],
  },
  {
    questionId: 'q4',
    number: 4,
    title: 'Sum of First N Natural Numbers',
    shortTitle: 'Sum of N',
    category: 'Math • Loops',
    difficulty: 'Easy',
    description:
      'Given a positive integer N, calculate the sum of the first N natural numbers.\n\n' +
      'The sequence always starts at 1 and ends at N.\n\n' +
      '1. N is always a positive integer.\n' +
      '2. The sequence starts at 1.\n' +
      '3. Include N in the calculation.\n' +
      '4. Return an integer.\n' +
      '5. Do not print the result.',
    inputDescription: 'n (int): Positive integer N.',
    returnDescription: 'int: Sum 1 + 2 + ... + N.',
    constraints: [
      '1 <= n <= 10^6',
      'Return an integer',
    ],
    functionName: 'sum_n',
    functionSignature: 'def sum_n(n: int) -> int:',
    starterBody: '    # Write your solution here\n    pass',
    comparisonMode: 'exact',
    sampleTestCases: [
      {
        id: 's1',
        input: 'n = 3',
        args: [3],
        expected: 6,
        explanation: '1 + 2 + 3 = 6.',
      },
      {
        id: 's2',
        input: 'n = 4',
        args: [4],
        expected: 10,
        explanation: '1 + 2 + 3 + 4 = 10.',
      },
      {
        id: 's3',
        input: 'n = 10',
        args: [10],
        expected: 55,
        explanation: 'Sum of first 10 natural numbers is 55.',
      },
    ],
    submissionTestCases: [
      // Visible 1-3
      { input: 'n = 3', args: [3], expected: 6 },
      { input: 'n = 4', args: [4], expected: 10 },
      { input: 'n = 10', args: [10], expected: 55 },
      // Hidden 4-25
      { input: 'n = 1', args: [1], expected: 1 },
      { input: 'n = 2', args: [2], expected: 3 },
      { input: 'n = 5', args: [5], expected: 15 },
      { input: 'n = 6', args: [6], expected: 21 },
      { input: 'n = 7', args: [7], expected: 28 },
      { input: 'n = 8', args: [8], expected: 36 },
      { input: 'n = 9', args: [9], expected: 45 },
      { input: 'n = 15', args: [15], expected: 120 },
      { input: 'n = 16', args: [16], expected: 136 },
      { input: 'n = 25', args: [25], expected: 325 },
      { input: 'n = 36', args: [36], expected: 666 },
      { input: 'n = 49', args: [49], expected: 1225 },
      { input: 'n = 50', args: [50], expected: 1275 },
      { input: 'n = 99', args: [99], expected: 4950 },
      { input: 'n = 100', args: [100], expected: 5050 },
      { input: 'n = 144', args: [144], expected: 10440 },
      { input: 'n = 250', args: [250], expected: 31375 },
      { input: 'n = 500', args: [500], expected: 125250 },
      { input: 'n = 1000', args: [1000], expected: 500500 },
      { input: 'n = 10000', args: [10000], expected: 50005000 },
      { input: 'n = 100000', args: [100000], expected: 5000050000 },
      { input: 'n = 1000000', args: [1000000], expected: 500000500000 },
    ],
  },
  {
    questionId: 'q5',
    number: 5,
    title: 'Two Sum',
    shortTitle: 'Two Sum',
    category: 'Hash Map • Arrays',
    difficulty: 'Easy',
    description:
      'Given a list of integers and a target value, find the indices of two distinct elements whose sum equals the target.\n\n' +
      'Return the two zero-based indices.\n\n' +
      '1. Every test case has exactly one valid pair.\n' +
      '2. The same array element cannot be used twice.\n' +
      '3. Return zero-based indices.\n' +
      '4. The order of the returned indices does not matter.\n' +
      '5. Return exactly two indices.\n' +
      '6. Do not return the element values.\n' +
      '7. Do not print the result.',
    inputDescription:
      'nums (list[int]): List of integers.\ntarget (int): Target sum.',
    returnDescription:
      'list[int]: Two distinct zero-based indices [i, j] such that nums[i] + nums[j] == target.',
    constraints: [
      '2 <= len(nums) <= 10000',
      '-10^9 <= nums[i], target <= 10^9',
      'Exactly one valid pair exists in every test case',
    ],
    functionName: 'two_sum',
    functionSignature: 'def two_sum(nums: list[int], target: int) -> list[int]:',
    starterBody: '    # Write your solution here\n    pass',
    comparisonMode: 'unordered_pair',
    sampleTestCases: [
      {
        id: 's1',
        input: 'nums = [2, 7, 11, 15], target = 9',
        args: [[2, 7, 11, 15], 9],
        expected: [0, 1],
        explanation: 'nums[0] + nums[1] = 2 + 7 = 9.',
      },
      {
        id: 's2',
        input: 'nums = [3, 2, 4], target = 6',
        args: [[3, 2, 4], 6],
        expected: [1, 2],
        explanation: 'nums[1] + nums[2] = 2 + 4 = 6.',
      },
      {
        id: 's3',
        input: 'nums = [3, 3], target = 6',
        args: [[3, 3], 6],
        expected: [0, 1],
        explanation: 'nums[0] + nums[1] = 3 + 3 = 6.',
      },
    ],
    submissionTestCases: [
      // Visible 1-3
      { input: 'nums = [2, 7, 11, 15], target = 9', args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { input: 'nums = [3, 2, 4], target = 6', args: [[3, 2, 4], 6], expected: [1, 2] },
      { input: 'nums = [3, 3], target = 6', args: [[3, 3], 6], expected: [0, 1] },
      // Hidden 4-25
      { input: 'nums = [1, 9], target = 10', args: [[1, 9], 10], expected: [0, 1] },
      { input: 'nums = [-5, 5], target = 0', args: [[-5, 5], 0], expected: [0, 1] },
      { input: 'nums = [10, 20, 30, 40], target = 30', args: [[10, 20, 30, 40], 30], expected: [0, 1] },
      { input: 'nums = [10, 20, 30, 40], target = 70', args: [[10, 20, 30, 40], 70], expected: [2, 3] },
      { input: 'nums = [5, 2, 9, 5], target = 10', args: [[5, 2, 9, 5], 10], expected: [0, 3] },
      { input: 'nums = [-3, -4, -9, -1], target = -10', args: [[-3, -4, -9, -1], -10], expected: [2, 3] },
      { input: 'nums = [-10, -2, -5, -8], target = -13', args: [[-10, -2, -5, -8], -13], expected: [2, 3] },
      { input: 'nums = [-8, 12, 3, 20], target = 4', args: [[-8, 12, 3, 20], 4], expected: [0, 1] },
      { input: 'nums = [15, -4, 9, -11, 2], target = 4', args: [[15, -4, 9, -11, 2], 4], expected: [0, 3] },
      { input: 'nums = [0, 4, 3, 0], target = 0', args: [[0, 4, 3, 0], 0], expected: [0, 3] },
      { input: 'nums = [1, 4, 6, 11, 16, 22], target = 23', args: [[1, 4, 6, 11, 16, 22], 23], expected: [0, 5] },
      { input: 'nums = [100, 25, 50, 75, 25], target = 50', args: [[100, 25, 50, 75, 25], 50], expected: [1, 4] },
      { input: 'nums = [7, 14, 20, 28, 35], target = 49', args: [[7, 14, 20, 28, 35], 49], expected: [1, 4] },
      { input: 'nums = [-20, 0, 5, 18, 25], target = -2', args: [[-20, 0, 5, 18, 25], -2], expected: [0, 3] },
      { input: 'nums = [1000000, -500000, 200, 300], target = 500000', args: [[1000000, -500000, 200, 300], 500000], expected: [0, 1] },
      { input: 'nums = [8, 1, 2, 3, 99], target = 107', args: [[8, 1, 2, 3, 99], 107], expected: [0, 4] },
      { input: 'nums = [4, 6, 12, 19, 25], target = 44', args: [[4, 6, 12, 19, 25], 44], expected: [3, 4] },
      { input: 'nums = [-1, -2, -3, 10, 20], target = 7', args: [[-1, -2, -3, 10, 20], 7], expected: [2, 3] },
      { input: 'nums = [9, 4, 4, 15, 21], target = 8', args: [[9, 4, 4, 15, 21], 8], expected: [1, 2] },
      {
        input: 'nums = [5000, 1..198, 5001], target = 10001',
        args: [
          [5000, ...Array.from({ length: 198 }, (_, i) => i + 1), 5001],
          10001,
        ],
        expected: [0, 199],
      },
      {
        input: 'nums = [1..250] + [100000, 200000] with target = 300000',
        args: [
          [...Array.from({ length: 250 }, (_, i) => i + 1), 100000, 200000],
          300000,
        ],
        expected: [250, 251],
      },
      {
        input: 'nums = [1000000000, 1..198, -1000000000] with target = 0',
        args: [
          [1000000000, ...Array.from({ length: 198 }, (_, i) => i + 1), -1000000000],
          0,
        ],
        expected: [0, 199],
      },
    ],
  },
];

export function getQuestionById(questionId) {
  return QUESTIONS.find((q) => q.questionId === questionId) || QUESTIONS[0];
}
